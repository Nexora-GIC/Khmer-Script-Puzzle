import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    type PointerEvent,
} from "react";

export type PadTool = "pen" | "eraser";

export interface DrawingPadHandle {
    undo: () => void;
    clear: () => void;
    /** PNG data URL of the drawing (transparent background) */
    toDataURL: () => string;
}

interface DrawingPadProps {
    tool?: PadTool;
    /** Pen colour. Defaults to the ink colour. */
    color?: string;
    /** Pen width in CSS pixels */
    penWidth?: number;
    className?: string;
    /** Called whenever strokes are added / removed. */
    onChange?: (strokeCount: number) => void;
}

interface Stroke {
    tool: PadTool;
    /** points as 0–1 fractions of the canvas, so the drawing survives resizing */
    points: [number, number][];
}

/** A finger / mouse drawing surface that scales with its container. */
export const DrawingPad = forwardRef<DrawingPadHandle, DrawingPadProps>(
    function DrawingPad(
        { tool = "pen", color = "#26332D", penWidth = 10, className, onChange },
        ref,
    ) {
        const canvasRef = useRef<HTMLCanvasElement>(null);
        const strokes = useRef<Stroke[]>([]);
        const current = useRef<Stroke | null>(null);

        const redraw = useCallback(() => {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext("2d");
            if (!canvas || !ctx) return;
            const { width, height } = canvas;
            const scale = width / Math.max(1, canvas.clientWidth);
            ctx.clearRect(0, 0, width, height);
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            for (const s of [
                ...strokes.current,
                ...(current.current ? [current.current] : []),
            ]) {
                const erase = s.tool === "eraser";
                ctx.globalCompositeOperation = erase
                    ? "destination-out"
                    : "source-over";
                ctx.strokeStyle = color;
                ctx.fillStyle = color;
                ctx.lineWidth = (erase ? penWidth * 2.2 : penWidth) * scale;
                const pts = s.points.map(
                    ([x, y]) => [x * width, y * height] as const,
                );
                if (pts.length === 1) {
                    ctx.beginPath();
                    ctx.arc(
                        pts[0][0],
                        pts[0][1],
                        ctx.lineWidth / 2,
                        0,
                        Math.PI * 2,
                    );
                    ctx.fill();
                    continue;
                }
                ctx.beginPath();
                pts.forEach(([x, y], i) =>
                    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y),
                );
                ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-over";
        }, [color, penWidth]);

        // keep the bitmap sharp and in step with the CSS size
        useEffect(() => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const fit = () => {
                const dpr = window.devicePixelRatio || 1;
                canvas.width = Math.max(
                    1,
                    Math.round(canvas.clientWidth * dpr),
                );
                canvas.height = Math.max(
                    1,
                    Math.round(canvas.clientHeight * dpr),
                );
                redraw();
            };
            fit();
            const ro = new ResizeObserver(fit);
            ro.observe(canvas);
            return () => ro.disconnect();
        }, [redraw]);

        useImperativeHandle(ref, () => ({
            undo() {
                strokes.current.pop();
                redraw();
                onChange?.(strokes.current.length);
            },
            clear() {
                strokes.current = [];
                redraw();
                onChange?.(0);
            },
            toDataURL: () => canvasRef.current?.toDataURL("image/png") ?? "",
        }));

        const pointFrom = (
            e: PointerEvent<HTMLCanvasElement>,
        ): [number, number] => {
            const r = e.currentTarget.getBoundingClientRect();
            return [
                (e.clientX - r.left) / r.width,
                (e.clientY - r.top) / r.height,
            ];
        };

        const down = (e: PointerEvent<HTMLCanvasElement>) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            current.current = { tool, points: [pointFrom(e)] };
            redraw();
        };
        const move = (e: PointerEvent<HTMLCanvasElement>) => {
            if (!current.current) return;
            current.current.points.push(pointFrom(e));
            redraw();
        };
        const up = () => {
            if (!current.current) return;
            strokes.current.push(current.current);
            current.current = null;
            redraw();
            onChange?.(strokes.current.length);
        };

        return (
            <canvas
                ref={canvasRef}
                className={className}
                style={{ touchAction: "none" }}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
            />
        );
    },
);
