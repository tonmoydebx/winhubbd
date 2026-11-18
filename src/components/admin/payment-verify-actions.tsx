import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyPayment } from "@/lib/admin/actions";

export function PaymentVerifyActions({
  paymentId,
  returnTo,
  canApprove = true,
  noteClassName,
}: {
  paymentId: string;
  returnTo: string;
  canApprove?: boolean;
  noteClassName?: string;
}) {
  return (
    <div className="w-full space-y-3 sm:w-72">
      <form action={verifyPayment} className="space-y-3">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <input type="hidden" name="decision" value="approve" />
        <Input
          name="note"
          maxLength={300}
          placeholder="Verification note (optional)"
          className={noteClassName}
        />
        <Button type="submit" size="sm" className="w-full" disabled={!canApprove}>
          Approve payment
        </Button>
      </form>
      <form action={verifyPayment} className="space-y-2">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <input type="hidden" name="decision" value="reject" />
        <Input
          name="note"
          maxLength={300}
          placeholder="Reject reason (optional)"
          className={noteClassName}
        />
        <Button type="submit" size="sm" variant="danger" className="w-full">
          Reject payment
        </Button>
      </form>
      {!canApprove ? (
        <p className="text-[12px] text-amber-800">
          Approve is blocked until the submitted amount matches the order total.
        </p>
      ) : null}
    </div>
  );
}
