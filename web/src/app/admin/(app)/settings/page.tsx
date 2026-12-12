"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useStaff } from "@/components/AdminShell";
import type { Department, StaffRole } from "@/lib/types";

interface Member { id: string; email: string; full_name: string | null; role: StaffRole; is_active: boolean }

export default function Settings() {
  const staff = useStaff();
  const isAdmin = staff.role === "admin";
  const [team, setTeam] = useState<Member[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newDept, setNewDept] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    api<Member[]>("/admin/users").then(setTeam).catch(() => {});
    api<Department[]>("/admin/departments").then(setDepartments).catch(() => {});
  };
  useEffect(load, []);

  async function run(fn: () => Promise<unknown>) {
    setError("");
    try { await fn(); load(); } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  }

  return (
    <div className="max-w-4xl space-y-8">
      <h1 className="text-2xl font-bold">Settings</h1>
      {error && <p className="text-sm text-red-700">{error}</p>}

      <section className="card">
        <h2 className="font-semibold">Team</h2>
        <p className="text-sm text-muted">People appear here after they sign in with their company email for the first time.</p>
        <table className="mt-4 w-full text-sm">
          <tbody>
            {team.map((m) => (
              <tr key={m.id} className="border-t border-line">
                <td className="py-3">
                  <p className="font-medium">{m.full_name ?? m.email}</p>
                  <p className="text-xs text-muted">{m.email}</p>
                </td>
                <td className="py-3">
                  <select className="input w-auto" disabled={!isAdmin} value={m.role}
                    onChange={(e) => run(() => api(`/admin/users/${m.id}`, { method: "PATCH", body: JSON.stringify({ role: e.target.value }) }))}>
                    <option value="admin">Admin</option>
                    <option value="recruiter">Recruiter / HR</option>
                    <option value="hiring_manager">Hiring manager</option>
                  </select>
                </td>
                <td className="py-3 text-right">
                  {isAdmin && m.id !== staff.id && (
                    <button className="text-xs text-muted hover:text-ink"
                      onClick={() => run(() => api(`/admin/users/${m.id}`, { method: "PATCH", body: JSON.stringify({ is_active: !m.is_active }) }))}>
                      {m.is_active ? "Deactivate" : "Reactivate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="font-semibold">Departments</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {departments.map((d) => (
            <li key={d.id} className="badge gap-2">
              {d.name}
              {isAdmin && <button onClick={() => run(() => api(`/admin/departments/${d.id}`, { method: "DELETE" }))}>×</button>}
            </li>
          ))}
        </ul>
        {isAdmin && (
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newDept.trim()) run(() => api("/admin/departments", { method: "POST", body: JSON.stringify({ name: newDept }) }).then(() => setNewDept(""))); }}>
            <input className="input" value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="New department" />
            <button className="btn-ghost">Add</button>
          </form>
        )}
      </section>
    </div>
  );
}
