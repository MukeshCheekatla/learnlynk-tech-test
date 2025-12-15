import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

type Task = {
    id: string;
    type: string;
    status: string;
    application_id: string;
    due_at: string;
};

export default function TodayDashboard() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    async function fetchTasks() {
        setLoading(true);
        setError(null);

        try {
            const today = new Date();
            const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString();
            const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString();

            const { data, error } = await supabase
                .from("tasks")
                .select("id, type, status, application_id, due_at")
                .gte("due_at", startOfDay)
                .lte("due_at", endOfDay)
                .neq("status", "completed");

            if (error) throw error;
            setTasks(data || []);
        } catch (err: any) {
            setError("Failed to load tasks");
        } finally {
            setLoading(false);
        }
    }

    async function markComplete(id: string) {
        try {
            const { error } = await supabase
                .from("tasks")
                .update({ status: "completed" })
                .eq("id", id);

            if (error) throw error;
            setTasks(tasks.filter((t) => t.id !== id));
        } catch (err: any) {
            alert("Failed to update task");
        }
    }

    useEffect(() => {
        fetchTasks();
    }, []);

    if (loading) return <div>Loading tasks...</div>;
    if (error) return <div style={{ color: "red" }}>{error}</div>;

    return (
        <main style={{ padding: "1.5rem" }}>
            <h1>Today&apos;s Tasks</h1>
            {tasks.length === 0 && <p>No tasks due today</p>}

            {tasks.length > 0 && (
                <table>
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Application</th>
                            <th>Due At</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tasks.map((t) => (
                            <tr key={t.id}>
                                <td>{t.type}</td>
                                <td>{t.application_id}</td>
                                <td>{new Date(t.due_at).toLocaleString()}</td>
                                <td>{t.status}</td>
                                <td>
                                    <button onClick={() => markComplete(t.id)}>
                                        Mark Complete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </main>
    );
}
