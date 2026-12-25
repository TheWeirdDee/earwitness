import type { Metadata } from "next";
import { UploadScreen } from "@/components/upload/UploadScreen";
import { upload } from "@/content/copy";

export const metadata: Metadata = { title: upload.title };

export default function Page() {
  return <UploadScreen />;
}
