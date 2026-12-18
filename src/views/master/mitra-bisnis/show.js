"use client";

import { useParams } from "next/navigation";
import MitraBisnisForm from "./form";

export default function ShowMitraBisnisScreen() {
  const { id } = useParams();
  return <MitraBisnisForm id={id} />;
}
