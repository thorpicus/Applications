import { createFileRoute } from "@tanstack/react-router";
import { TrainPage } from "../pages/train.page";

export const Route = createFileRoute("/")({
	component: TrainPage,
});
