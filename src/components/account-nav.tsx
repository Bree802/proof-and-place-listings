import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const AccountContext = createContext<{ user: User | null; ready: boolean }>({ user: null, ready: false });
export const useAccount = () => useContext(AccountContext);
export function AccountNav() {
  const { user, ready } = useAccount();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return <nav aria-label="Account" className="mx-auto flex max-w-md flex-wrap items-center justify-end gap-3 px-4 pt-3 text-sm">
    <Button variant="link" asChild className="mr-auto h-auto p-0"><Link to="/reels">Reels</Link></Button>
    <Button variant="link" asChild className="h-auto p-0"><Link to="/appwrite-auth">Payment account</Link></Button>
    {ready && (user ? <><Button variant="link" asChild className="h-auto p-0"><Link to="/manage">My listings / review</Link></Button><Button variant="ghost" size="sm" onClick={async () => { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }}>Sign out</Button></> : <Button variant="link" asChild className="h-auto p-0"><Link to="/auth">Sign in</Link></Button>)}
  </nav>;
}
