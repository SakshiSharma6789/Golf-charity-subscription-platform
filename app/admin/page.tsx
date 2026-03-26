import { requireAdmin } from "@/lib/auth/guards";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const ctx = await requireAdmin();
  // if (!ctx) {
  //   return (
  //     <div className="py-10">
  //       <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
  //         <h1 className="text-2xl font-semibold text-slate-900">Admin access required</h1>
  //         <p className="mt-2 text-sm text-slate-600">
  //           Ask a database operator to run:{" "}
  //           <code className="rounded bg-slate-100 px-1 text-xs">
  //             update public.profiles set role = &apos;admin&apos; where id = &apos;&lt;your auth user id&gt;&apos;;
  //           </code>
  //         </p>
  //       </div>
  //     </div>
  //   );
  // }

  if (!ctx) {
  return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-red-500">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          This section is only available for admin users.
        </p>

        <a
          href="/dashboard"
          className="mt-4 inline-block text-indigo-600 font-medium"
        >
          Go to Dashboard →
        </a>
      </div>
    </div>
  );
}

  return (
    <div className="py-10">
      <h1 className="text-2xl font-semibold text-slate-900">Administrator dashboard</h1>
      <p className="mt-2 text-sm text-slate-600">
        Simulate draws, publish official results, and verify winner proof uploads.
      </p>
      <div className="mt-6">
        <AdminDashboard />
      </div>
    </div>
  );
}
