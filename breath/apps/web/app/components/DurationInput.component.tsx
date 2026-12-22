import { Input } from "@breath/ui/shadcn/ui/input";
import { useEffect, useId, useState } from "react";
import { formatDuration, parseDuration } from "@/lib/time";

interface DurationInputProps {
	label: string;
	/** seconds */
	value: number | null;
	onChange: (seconds: number) => void;
	min?: number;
	max?: number;
	className?: string;
	/** shown under the field */
	hint?: string;
}

/** A time typed as 1:30, 90 or 1m30s; saved when it's a valid time, put back as m:ss on leaving the field. */
export function DurationInput({
	label,
	value,
	onChange,
	min = 0,
	max = 3600,
	className,
	hint,
}: DurationInputProps) {
	const id = useId();
	const [text, setText] = useState(value === null ? "" : formatDuration(value));
	const [focused, setFocused] = useState(false);
	useEffect(() => {
		if (!focused) setText(value === null ? "" : formatDuration(value));
	}, [value, focused]);
	const parsed = parseDuration(text);
	const invalid = text.trim() !== "" && (parsed === null || parsed < min || parsed > max);

	return (
		<div className={className}>
			<label htmlFor={id} className="mb-1 block text-sm font-medium">
				{label}
			</label>
			<Input
				id={id}
				inputMode="numeric"
				placeholder="m:ss"
				value={text}
				aria-invalid={invalid || undefined}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				onChange={(event) => {
					setText(event.target.value);
					const seconds = parseDuration(event.target.value);
					if (seconds !== null && seconds >= min && seconds <= max) onChange(seconds);
				}}
			/>
			{invalid ? (
				<p className="mt-1 text-xs text-destructive">
					Between {formatDuration(min)} and {formatDuration(max)}
				</p>
			) : (
				hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
			)}
		</div>
	);
}
