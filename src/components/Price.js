import { formatPrice } from "@/lib/format";
import { isDiscounted, salePrice } from "@/lib/price";

// Shows the sale price, with the original crossed out when discounted.
export function Price({ product, className }) {
  if (product?.price == null) return null;
  if (!isDiscounted(product)) return <p className={className}>{formatPrice(product.price)}</p>;
  return (
    <p className={className}>
      <span>{formatPrice(salePrice(product))}</span>{" "}
      <s className="opacity-60">
        <span className="sr-only">was </span>
        {formatPrice(product.price)}
      </s>
    </p>
  );
}
