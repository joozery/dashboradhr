"use client";

import { Printer } from "lucide-react";
import { Button } from "./Button";

export function PrintButton() {
  return <Button onClick={() => window.print()}><Printer size={16} />พิมพ์ / บันทึกเป็น PDF</Button>;
}
