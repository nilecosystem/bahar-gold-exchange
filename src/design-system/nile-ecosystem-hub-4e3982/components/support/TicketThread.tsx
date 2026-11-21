import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/button";
import { Badge } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/badge";
import { Textarea } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/textarea";
import { supabase } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/client";
import { useAuth } from "@/design-system/nile-ecosystem-hub-4e3982/lib/auth";
import { formatDate } from "@/design-system/nile-ecosystem-hub-4e3982/lib/nile";
import type { Database } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/types";

type Ticket = Database["public"]["Tables"]["support_tickets"]["Row"];

export const TICKET_STATUS: Record<string, { label: string; variant: "success" | "warning" | "muted" | "electric" }> = {
  open: { label: "Open", variant: "electric" },
  awaiting_user: { label: "Awaiting reply", variant: "warning" },
  resolved: { label: "Resolved", variant: "success" },
  closed: { label: "Closed", variant: "muted" },
};

export function TicketThread({ ticket, staff }: { ticket: Ticket; staff: boolean }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [body, setBody] = useState("");

  const messages = useQuery({
    queryKey: ["ticket-messages", ticket.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_messages").select("*").eq("ticket_id", ticket.id).order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const reply = useMutation({
    mutationFn: async () => {
      const text = body.trim();
      if (!text || text.length > 5000) throw new Error("Message must be 1–5000 characters");
      const { error } = await supabase.from("ticket_messages").insert({ ticket_id: ticket.id, body: text, is_staff: staff, author_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["ticket-messages", ticket.id] });
      qc.invalidateQueries({ queryKey: ["my-tickets"] });
      qc.invalidateQueries({ queryKey: ["admin-tickets"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="card-panel flex flex-col p-5">
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h3 className="font-sans text-lg font-semibold">{ticket.subject}</h3>
          <p className="text-xs capitalize text-muted-foreground">{ticket.category} · opened {formatDate(ticket.created_at, true)}</p>
        </div>
        <Badge variant={TICKET_STATUS[ticket.status]?.variant ?? "muted"}>{TICKET_STATUS[ticket.status]?.label ?? ticket.status}</Badge>
      </div>
      <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
        {messages.data?.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-xl p-3 text-sm ${m.is_staff ? "bg-gold-soft" : "ml-auto bg-electric-soft"}`}>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">{m.is_staff ? "Nile Support" : staff ? "Customer" : "You"} · {formatDate(m.created_at, true)}</p>
            <p className="whitespace-pre-line">{m.body}</p>
          </div>
        ))}
      </div>
      {ticket.status !== "closed" && (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <Textarea rows={3} maxLength={5000} placeholder="Write a reply…" value={body} onChange={(e) => setBody(e.target.value)} />
          <Button variant="gold" onClick={() => reply.mutate()} disabled={reply.isPending || !body.trim()}>
            {staff ? "Send staff reply" : "Send reply"}
          </Button>
        </div>
      )}
    </div>
  );
}
