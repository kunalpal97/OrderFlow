"""
Automated tests covering all three acceptance scenarios from the spec:
  1. Successful order placement
  2. Insufficient stock (whole order rejected, stock unchanged)
  3. Invalid state transitions (server rejects them even if UI would hide them)

Plus additional tests for:
  - Idempotent cancellation (stock not restored twice)
  - Full fulfilment flow: Placed → Packed → Shipped
  - Dashboard stats
  - Product listing
"""


class TestProductEndpoints:
    def test_list_products(self, client):
        """Should return at least 5 products (test seeds 5; lifespan may add more)."""
        resp = client.get("/api/v1/products/")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) >= 5  # 5 test products + potentially seeded catalogue
        skus = {p["sku"] for p in data}
        assert "TEST-A" in skus

    def test_product_stock_flags(self, client):
        """Product B should be out_of_stock. Product E should be low_stock."""
        resp = client.get("/api/v1/products/")
        assert resp.status_code == 200
        products = {p["sku"]: p for p in resp.json()}
        assert products["TEST-B"]["in_stock"] is False
        assert products["TEST-B"]["stock"] == 0
        assert products["TEST-E"]["low_stock"] is True
        assert products["TEST-E"]["stock"] == 1


class TestOrderCreation:
    def test_successful_order_placement(self, client):
        """
        Acceptance: Place a valid order — returns 201, deducts stock.
        (Product A has 5 units → order 2; A should now have 3)
        """
        resp = client.post(
            "/api/v1/orders/",
            json={"items": [{"product_id": 1, "quantity": 2}]},
        )
        assert resp.status_code == 201, resp.json()
        order = resp.json()
        assert order["status"] == "placed"
        assert order["reference"].startswith("ORD-")
        assert len(order["items"]) == 1
        assert float(order["total"]) == 200.00  # 2 × 100.00

        # Verify stock was deducted
        stock_resp = client.get("/api/v1/products/1")
        assert stock_resp.status_code == 200
        assert stock_resp.json()["stock"] == 3

    def test_multi_item_order_success(self, client):
        """Multi-item order with sufficient stock should succeed."""
        resp = client.post(
            "/api/v1/orders/",
            json={
                "items": [
                    {"product_id": 1, "quantity": 1},  # A: 5 → 4
                    {"product_id": 3, "quantity": 2},  # C: 10 → 8
                ],
                "notes": "Test multi-item",
            },
        )
        assert resp.status_code == 201, resp.json()
        order = resp.json()
        assert len(order["items"]) == 2
        assert float(order["total"]) == 200.00  # 1×100 + 2×50

    def test_insufficient_stock_whole_order_rejected(self, client):
        """
        Acceptance: Product A has 5 units and B has 0.
        An order for 2×A and 1×B must fail; A must still have 5. No order created.
        """
        resp = client.post(
            "/api/v1/orders/",
            json={
                "items": [
                    {"product_id": 1, "quantity": 2},  # A: 5, requesting 2 ✓
                    {"product_id": 2, "quantity": 1},  # B: 0, requesting 1 ✗
                ]
            },
        )
        assert resp.status_code == 422
        detail = resp.json()["detail"]
        assert "Insufficient stock" in detail["message"]
        assert any("Product B" in e for e in detail["errors"])

        # Verify A still has 5 (untouched)
        stock_resp = client.get("/api/v1/products/1")
        assert stock_resp.json()["stock"] == 5

        # Verify no order was created
        orders_resp = client.get("/api/v1/orders/")
        assert orders_resp.json()["total"] == 0

    def test_out_of_stock_single_item_rejected(self, client):
        """Single out-of-stock item should also be rejected with 422."""
        resp = client.post(
            "/api/v1/orders/",
            json={"items": [{"product_id": 2, "quantity": 1}]},
        )
        assert resp.status_code == 422

    def test_exceeding_available_stock_rejected(self, client):
        """Requesting more than available should fail."""
        resp = client.post(
            "/api/v1/orders/",
            json={"items": [{"product_id": 1, "quantity": 10}]},  # only 5 in stock
        )
        assert resp.status_code == 422
        assert "Product A" in str(resp.json())

    def test_empty_order_rejected(self, client):
        """Empty items list must be rejected with validation error."""
        resp = client.post("/api/v1/orders/", json={"items": []})
        assert resp.status_code == 422

    def test_zero_quantity_rejected(self, client):
        """Quantity ≤ 0 must be rejected."""
        resp = client.post(
            "/api/v1/orders/",
            json={"items": [{"product_id": 1, "quantity": 0}]},
        )
        assert resp.status_code == 422

    def test_duplicate_product_ids_rejected(self, client):
        """Same product_id appearing twice in items must be rejected."""
        resp = client.post(
            "/api/v1/orders/",
            json={"items": [
                {"product_id": 1, "quantity": 1},
                {"product_id": 1, "quantity": 2},
            ]},
        )
        assert resp.status_code == 422


class TestOrderStatusTransitions:
    def _place_order(self, client, product_id=1, quantity=1):
        resp = client.post(
            "/api/v1/orders/",
            json={"items": [{"product_id": product_id, "quantity": quantity}]},
        )
        assert resp.status_code == 201
        return resp.json()

    def test_full_fulfilment_flow(self, client):
        """Acceptance: Placed → Packed → Shipped is the happy path."""
        order = self._place_order(client)
        order_id = order["id"]

        # Pack it
        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "packed", "note": "Picked and packed"},
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "packed"

        # Ship it
        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "shipped", "note": "Dispatched via courier"},
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "shipped"

        # Verify status log has 3 entries (placed, packed, shipped)
        detail = client.get(f"/api/v1/orders/{order_id}").json()
        assert len(detail["status_logs"]) == 3

    def test_cancel_from_placed_restores_stock(self, client):
        """
        Acceptance: Place order for 2×A, cancel it. Stock restored to 5.
        """
        order = self._place_order(client, product_id=1, quantity=2)
        order_id = order["id"]

        # Stock should now be 3
        assert client.get("/api/v1/products/1").json()["stock"] == 3

        # Cancel
        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "cancelled"},
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "cancelled"

        # Stock restored to 5
        assert client.get("/api/v1/products/1").json()["stock"] == 5

    def test_cancel_from_packed_restores_stock(self, client):
        """Cancel from Packed should also restore stock."""
        order = self._place_order(client, product_id=1, quantity=1)
        order_id = order["id"]

        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"})
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "cancelled"})

        assert client.get("/api/v1/products/1").json()["stock"] == 5  # fully restored

    def test_idempotent_cancellation_does_not_double_restore(self, client):
        """
        Acceptance: Repeating cancellation must NOT increase stock again.
        """
        order = self._place_order(client, product_id=1, quantity=2)
        order_id = order["id"]

        # First cancel
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "cancelled"})
        assert client.get("/api/v1/products/1").json()["stock"] == 5

        # Second cancel — should be a no-op (idempotent)
        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "cancelled"},
        )
        assert resp.status_code == 200  # idempotent — not an error
        assert client.get("/api/v1/products/1").json()["stock"] == 5  # still 5, NOT 7

    def test_invalid_transition_placed_to_shipped_rejected(self, client):
        """
        Acceptance: Server must reject skipped transitions even if UI hides the button.
        Placed → Shipped (skipping Packed) must be rejected with 422.
        """
        order = self._place_order(client)
        order_id = order["id"]

        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "shipped"},
        )
        assert resp.status_code == 422
        detail = resp.json()["detail"]
        assert "not allowed" in detail["message"]

    def test_invalid_transition_shipped_to_placed_rejected(self, client):
        """Cannot go backwards — Shipped → Placed must be rejected."""
        order = self._place_order(client)
        order_id = order["id"]
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"})
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"})

        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "placed"},
        )
        assert resp.status_code == 422

    def test_shipped_order_cannot_be_cancelled(self, client):
        """Terminal state — Shipped → Cancelled must be rejected."""
        order = self._place_order(client)
        order_id = order["id"]
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"})
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "shipped"})

        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "cancelled"},
        )
        assert resp.status_code == 422

    def test_packed_to_placed_rejected(self, client):
        """Packed → Placed (backwards) must be rejected."""
        order = self._place_order(client)
        order_id = order["id"]
        client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "packed"})

        resp = client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "placed"},
        )
        assert resp.status_code == 422


class TestOrderSearch:
    def test_search_by_reference(self, client):
        """Should return matching order when searching by partial reference."""
        order = client.post(
            "/api/v1/orders/",
            json={"items": [{"product_id": 1, "quantity": 1}]},
        ).json()
        ref = order["reference"]

        resp = client.get(f"/api/v1/orders/?search= {ref} ")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 1
        assert data["items"][0]["reference"] == ref

    def test_filter_by_status(self, client):
        """Status filter should only return orders of that status."""
        # Place two orders
        client.post("/api/v1/orders/", json={"items": [{"product_id": 1, "quantity": 1}]})
        o2 = client.post("/api/v1/orders/", json={"items": [{"product_id": 3, "quantity": 1}]}).json()

        # Pack the second
        client.patch(f"/api/v1/orders/{o2['id']}/status", json={"status": "packed"})

        placed = client.get("/api/v1/orders/?status=placed").json()
        packed = client.get("/api/v1/orders/?status=packed").json()

        assert placed["total"] == 1
        assert packed["total"] == 1

    def test_pagination(self, client):
        """Pagination parameters should be respected."""
        for _ in range(5):
            client.post("/api/v1/orders/", json={"items": [{"product_id": 3, "quantity": 1}]})

        page1 = client.get("/api/v1/orders/?page=1&page_size=3").json()
        page2 = client.get("/api/v1/orders/?page=2&page_size=3").json()

        assert len(page1["items"]) == 3
        assert len(page2["items"]) == 2
        assert page1["total"] == 5
        assert page1["total_pages"] == 2


class TestDashboard:
    def test_dashboard_stats(self, client):
        """Dashboard should reflect order counts and revenue correctly."""
        # Place 2 orders, cancel 1
        o1 = client.post("/api/v1/orders/", json={"items": [{"product_id": 1, "quantity": 1}]}).json()
        client.post("/api/v1/orders/", json={"items": [{"product_id": 3, "quantity": 2}]})
        client.patch(f"/api/v1/orders/{o1['id']}/status", json={"status": "cancelled"})

        resp = client.get("/api/v1/orders/stats/dashboard")
        assert resp.status_code == 200
        stats = resp.json()
        assert stats["total_orders"] == 2
        assert stats["cancelled"] == 1
        assert stats["placed"] == 1
        # Cancelled order should not count toward revenue
        assert float(stats["total_revenue"]) == 100.00  # 2 × 50.00 from C
