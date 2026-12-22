import { createFileRoute } from "@tanstack/react-router";
import { BoltPage } from "../pages/bolt.page";

export const Route = createFileRoute("/bolt")({
	component: BoltPage,
});
