from decimal import ROUND_HALF_UP, Decimal
from typing import Any

PENNY = Decimal("0.01")


def to_decimal(val: Any) -> Decimal:
    """Safely convert any numeric or string value to Decimal."""
    if val is None or val == "":
        return Decimal("0.00")
    if isinstance(val, int | str):
        return Decimal(str(val))
    if isinstance(val, float):
        return Decimal(str(round(val, 6)))
    if isinstance(val, Decimal):
        return val
    return Decimal(str(val))


def quantize_money(amount: Decimal) -> Decimal:
    """Quantize to 2 decimal places using standard accounting round-half-up."""
    return amount.quantize(PENNY, rounding=ROUND_HALF_UP)


def compute_line_item(
    quantity: int | float | Decimal,
    unit_price: int | float | Decimal,
    discount_percent: int | float | Decimal = 0,
    tax_percent: int | float | Decimal = 0,
) -> dict[str, Any]:
    """Compute exact financial totals for a single quote or invoice line item."""
    qty = max(Decimal("0"), to_decimal(quantity))
    price = max(Decimal("0.00"), to_decimal(unit_price))
    disc_pct = min(Decimal("100.00"), max(Decimal("0.00"), to_decimal(discount_percent)))
    tax_pct = max(Decimal("0.00"), to_decimal(tax_percent))

    base_amount = qty * price
    discount_amount = base_amount * (disc_pct / Decimal("100"))
    taxable_amount = base_amount - discount_amount
    tax_amount = taxable_amount * (tax_pct / Decimal("100"))
    total_amount = taxable_amount + tax_amount

    return {
        "quantity": float(quantize_money(qty)),
        "unitPrice": float(quantize_money(price)),
        "discountPercent": float(quantize_money(disc_pct)),
        "taxPercent": float(quantize_money(tax_pct)),
        "discountAmount": float(quantize_money(discount_amount)),
        "taxAmount": float(quantize_money(tax_amount)),
        "total": float(quantize_money(total_amount)),
    }


def compute_quote_totals(line_items: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute exact grand totals from a collection of line items."""
    computed_items = []
    subtotal = Decimal("0.00")
    total_discount = Decimal("0.00")
    total_tax = Decimal("0.00")
    grand_total = Decimal("0.00")

    for item in line_items:
        desc = item.get("description", "Item")
        qty = item.get("quantity", 1)
        price = item.get("unitPrice", 0.0)
        disc_pct = item.get("discountPercent", 0.0)
        tax_pct = item.get("taxPercent", 0.0)

        calc = compute_line_item(qty, price, disc_pct, tax_pct)
        item_dict = {
            "description": desc,
            "quantity": calc["quantity"],
            "unitPrice": calc["unitPrice"],
            "discountPercent": calc["discountPercent"],
            "taxPercent": calc["taxPercent"],
            "total": calc["total"],
        }
        computed_items.append(item_dict)

        base = to_decimal(calc["quantity"]) * to_decimal(calc["unitPrice"])
        subtotal += base
        total_discount += to_decimal(calc["discountAmount"])
        total_tax += to_decimal(calc["taxAmount"])
        grand_total += to_decimal(calc["total"])

    return {
        "lineItems": computed_items,
        "subtotal": float(quantize_money(subtotal)),
        "totalDiscount": float(quantize_money(total_discount)),
        "totalTax": float(quantize_money(total_tax)),
        "grandTotal": float(quantize_money(grand_total)),
    }


def reconcile_receipt_amounts(
    line_items: list[dict[str, Any]],
    tax_amount: float | Decimal = 0.0,
    grand_total: float | Decimal = 0.0,
    tolerance: float = 0.05,
) -> tuple[bool, float]:
    """Reconcile extracted OCR receipt line items against stated grand total.

    Returns:
        tuple[is_reconciled, discrepancy_amount]
    """
    stated_total = quantize_money(to_decimal(grand_total))
    stated_tax = quantize_money(to_decimal(tax_amount))

    sum_lines = Decimal("0.00")
    for li in line_items:
        qty = to_decimal(li.get("quantity", 1))
        price = to_decimal(li.get("unitPrice", li.get("totalPrice", 0)))
        line_tot = to_decimal(li.get("totalPrice", qty * price))
        sum_lines += line_tot

    computed_total = quantize_money(sum_lines + stated_tax)
    discrepancy = float(abs(computed_total - stated_total))
    is_reconciled = discrepancy <= tolerance
    return is_reconciled, discrepancy

