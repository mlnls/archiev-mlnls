"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

/** 글이 없을 때 주인에게만 "첫 글 쓰기"를 보여 줍니다. 서버 HTML에는 없습니다 */
export function FirstPostLink() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    api<{ admin: boolean }>("/auth/me").then((r) => setAdmin(r.admin)).catch(() => {});
  }, []);
  if (!admin) return null;
  return <Link href="/write" className="btn btn-accent">첫 글 쓰기</Link>;
}
