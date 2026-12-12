type Caller = { isServiceRole: boolean; isAdmin: boolean; email?: string | null }
export function canSendTransactionalEmail(caller: Caller, template: string, recipient: string): boolean {
  if (caller.isServiceRole || caller.isAdmin) return true
  return (template === 'user-welcome' || template === 'marketing-card-ready') &&
    !!caller.email && caller.email.trim().toLowerCase() === recipient.trim().toLowerCase()
}
