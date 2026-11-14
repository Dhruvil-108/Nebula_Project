from app.engines.pricing import (
    compute_line_item,
    compute_quote_totals,
    quantize_money,
    reconcile_receipt_amounts,
    to_decimal,
)


def test_quantize_money_half_up():
    assert str(quantize_money(to_decimal("12.345"))) == "12.35"
    assert str(quantize_money(to_decimal("12.344"))) == "12.34"
    assert str(quantize_money(to_decimal("0"))) == "0.00"


def test_compute_line_item_standard():
    # 5 licenses at $100 with 10% discount and 8% tax
    # Base: 500, Discount: 50 -> Taxable: 450 -> Tax: 36 -> Total: 486
    line = compute_line_item(quantity=5, unit_price=100.0, discount_percent=10.0, tax_percent=8.0)
    assert line["quantity"] == 5.0
    assert line["unitPrice"] == 100.0
    assert line["discountAmount"] == 50.0
    assert line["taxAmount"] == 36.0
    assert line["total"] == 486.0


def test_compute_line_item_edge_cases():
    # Negative quantity and price clamped to 0
    neg_line = compute_line_item(quantity=-5, unit_price=-20.0)
    assert neg_line["quantity"] == 0.0
    assert neg_line["unitPrice"] == 0.0
    assert neg_line["total"] == 0.0

    # 100% discount
    free_line = compute_line_item(quantity=10, unit_price=50.0, discount_percent=100.0, tax_percent=10.0)
    assert free_line["discountAmount"] == 500.0
    assert free_line["taxAmount"] == 0.0
    assert free_line["total"] == 0.0


def test_compute_quote_totals():
    items = [
        {"description": "Item A", "quantity": 2, "unitPrice": 100.0, "discountPercent": 10.0, "taxPercent": 0.0},
        {"description": "Item B", "quantity": 1, "unitPrice": 50.0, "discountPercent": 0.0, "taxPercent": 10.0},
    ]
    # Item A: Base 200, Disc 20 -> Tot 180
    # Item B: Base 50, Tax 5 -> Tot 55
    # Subtotal = 250, TotalDiscount = 20, TotalTax = 5, GrandTotal = 235
    totals = compute_quote_totals(items)
    assert totals["subtotal"] == 250.0
    assert totals["totalDiscount"] == 20.0
    assert totals["totalTax"] == 5.0
    assert totals["grandTotal"] == 235.0
    assert len(totals["lineItems"]) == 2


def test_reconcile_receipt_amounts():
    lines = [
        {"quantity": 1, "unitPrice": 45.00, "totalPrice": 45.00},
        {"quantity": 2, "unitPrice": 15.00, "totalPrice": 30.00},  # total 30
    ]
    # Sum of items: 75.00, Tax: 5.00 -> Grand Total: 80.00
    is_ok, diff = reconcile_receipt_amounts(lines, tax_amount=5.00, grand_total=80.00, tolerance=0.05)
    assert is_ok is True
    assert diff == 0.0

    # Small rounding variance within tolerance
    is_ok_tol, diff_tol = reconcile_receipt_amounts(lines, tax_amount=5.00, grand_total=80.03, tolerance=0.05)
    assert is_ok_tol is True
    assert round(diff_tol, 2) == 0.03

    # Large discrepancy exceeding tolerance
    is_bad, diff_bad = reconcile_receipt_amounts(lines, tax_amount=5.00, grand_total=120.00, tolerance=0.05)
    assert is_bad is False
    assert diff_bad == 40.0
