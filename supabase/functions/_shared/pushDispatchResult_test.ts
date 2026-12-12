import { hasConfirmedPushSend } from "./pushDispatchResult.ts";
Deno.test("only actual provider acceptance counts as sent", () => {
  for (const v of [null, {}, {success:true, skipped:"no_devices"}, {success:false, results:[{status:"sent"}]}, {success:true, results:[{status:"would_send_fcm"},{status:"failed"}]}, {success:true, results:[]}]) {
    if (hasConfirmedPushSend(v)) throw new Error("false delivery confirmation");
  }
  if (!hasConfirmedPushSend({success:true, results:[{status:"failed"},{status:"sent"}]})) throw new Error("valid acceptance rejected");
});
