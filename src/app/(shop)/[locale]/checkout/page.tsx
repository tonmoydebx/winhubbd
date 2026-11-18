import { CheckoutClient } from "./checkout-client";
import { getCheckoutPaymentMethods } from "@/lib/payments";

export default async function CheckoutPage() {
  const paymentMethods = await getCheckoutPaymentMethods();
  return <CheckoutClient paymentMethods={paymentMethods} />;
}
