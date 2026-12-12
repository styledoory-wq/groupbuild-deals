import { canSendTransactionalEmail as allowed } from "./transactionalEmailAccess.ts"
Deno.test("ordinary users can request only their own welcome and marketing emails", () => {
  const user = { isServiceRole: false, isAdmin: false, email: "me@example.test" }
  for (const template of ["user-welcome","marketing-card-ready"]) {
    if (!allowed(user, template, "ME@example.test")) throw new Error("self denied")
    if (allowed(user, template, "other@example.test")) throw new Error("other allowed")
  }
  for (const template of ["admin-notification","refund-notice","deposit-confirmation","referral-reward","join-confirmation","supplier-approved"]) {
    if (allowed(user, template, user.email)) throw new Error("system template allowed")
  }
  if (allowed({...user,email:null}, "user-welcome", user.email)) throw new Error("anonymous allowed")
  if (!allowed({...user,isAdmin:true}, "referral-reward", "other@example.test")) throw new Error("admin denied")
  if (!allowed({...user,isServiceRole:true}, "join-confirmation", "other@example.test")) throw new Error("service denied")
})
