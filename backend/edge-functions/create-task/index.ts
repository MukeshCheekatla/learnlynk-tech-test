// LearnLynk Tech Test - Task 3: Edge Function create-task

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const VALID_TYPES = ["call", "email", "review"];

serve(async (req: Request) => {
    if (req.method !== "POST") {
        return new Response(JSON.stringify({ error: "Method not allowed" }), {
            status: 405,
            headers: { "Content-Type": "application/json" },
        });
    }

    try {
        const { application_id, task_type, due_at } = await req.json();

        // Validate task_type
        if (!VALID_TYPES.includes(task_type)) {
            return new Response(
                JSON.stringify({ error: "task_type must be call, email, or review" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        // Validate due_at is a future timestamp
        const dueDate = new Date(due_at);
        if (isNaN(dueDate.getTime()) || dueDate <= new Date()) {
            return new Response(
                JSON.stringify({ error: "due_at must be a valid future timestamp" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        // Get tenant_id from application
        const { data: app } = await supabase
            .from("applications")
            .select("tenant_id")
            .eq("id", application_id)
            .single();

        if (!app) {
            return new Response(
                JSON.stringify({ error: "Application not found" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        // Insert task
        const { data, error } = await supabase
            .from("tasks")
            .insert({
                tenant_id: app.tenant_id,
                application_id,
                type: task_type,
                due_at: dueDate.toISOString(),
            })
            .select()
            .single();

        if (error) {
            return new Response(
                JSON.stringify({ error: error.message }),
                { status: 500, headers: { "Content-Type": "application/json" } }
            );
        }

        // Emit realtime event
        await supabase.channel("tasks")
            .send({
                type: "broadcast",
                event: "task.created",
                payload: { task_id: data.id, application_id },
            });

        return new Response(
            JSON.stringify({ success: true, task_id: data.id }),
            { status: 200, headers: { "Content-Type": "application/json" } }
        );
    } catch (err) {
        return new Response(
            JSON.stringify({ error: "Internal server error" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }
});
