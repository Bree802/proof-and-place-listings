import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import { Button } from "@/components/ui/button";

export function AccountNav() {
  const { userId, ready, signOut } = useAppwriteAccount();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return <nav aria-label="Account" className="mx-auto flex max-w-md flex-wrap items-center justify-end gap-3 px-4 pt-3 text-sm">
    <Button variant="link" asChild className="mr-auto h-auto p-0"><Link to="/reels">Featured</Link></Button>
    <Button variant="link" asChild className="h-auto p-0"><Link to="/appwrite-auth">Payment account</Link></Button>
    {ready && (userId ? <><Button variant="link" asChild className="h-auto p-0"><Link to="/manage">My listings / review</Link></Button><Button variant="ghost" size="sm" onClick={async () => { await queryClient.cancelQueries(); queryClient.clear(); await signOut(); await navigate({ to: "/auth", replace: true }); }}>Sign out</Button></> : <Button variant="link" asChild className="h-auto p-0"><Link to="/appwrite-auth">Sign in</Link></Button>)}
  </nav>;
}

