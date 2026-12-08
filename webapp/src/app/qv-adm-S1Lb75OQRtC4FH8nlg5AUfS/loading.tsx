import { AdminInitLoader } from "./components/admin-init-loader";

export default function AdminLoading() {
  return (
    <AdminInitLoader
      stageCode="02"
      statusText="Loading administrative environment and database records..."
    />
  );
}
