import { Input } from "@breath/ui/shadcn/ui/input";
import { useId } from "react";

interface NumberInputProps {
	label: string;
	value: number;
	onChange: (value: number) => void;
	min: number;
	max: number;
	step?: number;
	/** shown after the number, e.g. "%" */
	suffix?: string;
	className?: string;
}

/** A whole number within limits; anything outside them is held at the nearest limit. */
export function NumberInput({
	label,
	value,
	onChange,
	min,
	max,
	step = 1,
	suffix,
	className,
}: NumberInputProps) {
	const id = useId();
	return (
		<div className={className}>
			<label htmlFor={id} className="mb-1 block text-sm font-medium">
				{label}
			</label>
			<div className="flex items-center gap-2">
				<Input
					id={id}
					type="number"
					inputMode="numeric"
					min={min}
					max={max}
					step={step}
					value={value}
					onChange={(event) => {
						const next = Number(event.target.value);
						if (event.target.value !== "" && Number.isFinite(next))
							onChange(Math.min(max, Math.max(min, next)));
					}}
				/>
				{suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
			</div>
		</div>
	);
}
