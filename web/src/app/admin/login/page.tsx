import { redirect } from "next/navigation";

// Staff now use the shared sign-in page; company emails get the hiring workspace.
export default function StaffLogin() {
  redirect("/login?next=/admin");
}
