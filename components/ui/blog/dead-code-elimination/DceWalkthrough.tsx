'use client';

import { useMemo, useState } from 'react';

import { Button, Figure } from '../Figure';

type Variant = 'used-values' | 'unused' | 'fixed-point' | 'llvm';

const UNUSED = [
    { line: 'a: int = const 4', reason: 'needed by sum' },
    { line: 'b: int = const 2', reason: 'needed by sum' },
    {
        line: 'c: int = const 100',
        reason: 'no instruction reads c',
        removedAt: 1,
    },
    {
        line: 'd: int = mul a b',
        reason: 'no instruction reads d',
        removedAt: 2,
    },
    { line: 'sum: int = add a b', reason: 'used by print' },
    { line: 'print sum', reason: 'observable side effect' },
];

const FIXED_POINT = [
    { line: 'x: int = const 5', removedAt: 4 },
    { line: 't1: int = add x x', removedAt: 3 },
    { line: 't2: int = mul t1 x', removedAt: 2 },
    { line: 't3: int = sub t2 t1', removedAt: 1 },
    { line: 'result: int = add x x' },
    { line: 'print result' },
];

const LLVM_STEPS = [
    'Inspect an instruction. If it is not trivially dead, leave it alone.',
    'Delete a dead instruction and temporarily detach each operand.',
    'When an operand has no remaining uses, add its defining instruction to the worklist.',
    'Pop the worklist and repeat until it is empty.',
];

const ARGUMENT_SCANS = [
    { instruction: 'c: int = const 100', args: [] },
    { instruction: 'd: int = mul a b', args: ['a', 'b'] },
    { instruction: 'sum: int = add a b', args: ['a', 'b'] },
    { instruction: 'print sum', args: ['sum'] },
];

export const DceWalkthrough = ({ variant }: { variant: Variant }) => {
    const [step, setStep] = useState(0);
    const maxStep = variant === 'unused' ? 2 : 4;

    const reset = () => setStep(0);
    const next = () =>
        setStep(current => (current >= maxStep ? 0 : current + 1));

    const content = useMemo(() => {
        if (variant === 'used-values') return <UsedValues step={step} />;
        if (variant === 'unused') return <Unused step={step} />;
        if (variant === 'fixed-point') return <FixedPoint step={step} />;
        return <LlvmWorklist step={step} />;
    }, [step, variant]);

    const captions: Record<Variant, string> = {
        'used-values':
            'fig 1 — scan each instruction’s arguments; only named values enter used_args.',
        unused: 'fig 2 — DCE removes results that no later instruction reads, while keeping the observable print.',
        'fixed-point':
            'fig 3 — removing one instruction can make an earlier instruction dead; repeat until the program stops changing.',
        llvm: 'fig 4 — LLVM uses a worklist to revisit definitions that become unused after a deletion.',
    };

    return (
        <Figure
            caption={captions[variant]}
            controls={
                <>
                    <Button onClick={next}>
                        {step >= maxStep ? 'replay' : 'next step'}
                    </Button>
                    <Button onClick={reset}>reset</Button>
                    <span
                        className="ml-1 text-[12px]"
                        style={{
                            color: 'var(--paper-faint)',
                            fontFamily: 'var(--font-mono)',
                        }}
                    >
                        step {step} / {maxStep}
                    </span>
                </>
            }
        >
            {content}
        </Figure>
    );
};

const UsedValues = ({ step }: { step: number }) => {
    const current = step === 0 ? undefined : ARGUMENT_SCANS[step - 1];
    const values = Array.from(
        new Set(ARGUMENT_SCANS.slice(0, step).flatMap(scan => scan.args)),
    );

    return (
        <div className="grid gap-4 sm:grid-cols-[1.25fr_.75fr]">
            <div
                className="overflow-hidden rounded-[4px] border"
                style={{ borderColor: 'var(--paper-line)' }}
            >
                {ARGUMENT_SCANS.map((scan, index) => {
                    const active = index === step - 1;
                    const scanned = index < step;
                    return (
                        <div
                            key={scan.instruction}
                            className="grid grid-cols-[2.25rem_1fr] border-b px-3 py-2 last:border-b-0"
                            style={{
                                borderColor: 'var(--paper-line)',
                                background: active
                                    ? 'color-mix(in oklab, var(--term-blue) 10%, transparent)'
                                    : 'transparent',
                                opacity: step === 0 || scanned ? 1 : 0.42,
                                transition: 'background 220ms, opacity 220ms',
                            }}
                        >
                            <span
                                className="text-[12px]"
                                style={{
                                    color: 'var(--paper-faint)',
                                    fontFamily: 'var(--font-mono)',
                                }}
                            >
                                {String(index + 1).padStart(2, '0')}
                            </span>
                            <span
                                className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]"
                                style={{ fontFamily: 'var(--font-mono)' }}
                            >
                                <span style={{ color: 'var(--paper-bright)' }}>
                                    {scan.instruction}
                                </span>
                                {scanned && (
                                    <span
                                        style={{
                                            color: scan.args.length
                                                ? 'var(--term-blue)'
                                                : 'var(--paper-faint)',
                                            fontFamily: 'var(--font-sans)',
                                        }}
                                    >
                                        {scan.args.length
                                            ? `args: ${scan.args.join(', ')}`
                                            : 'no arguments'}
                                    </span>
                                )}
                            </span>
                        </div>
                    );
                })}
            </div>
            <aside
                className="grid content-center gap-3 rounded-[4px] border p-3"
                style={{ borderColor: 'var(--paper-line)' }}
            >
                <Label>used_args</Label>
                <div
                    className="flex min-h-8 flex-wrap gap-2"
                    style={{ fontFamily: 'var(--font-mono)' }}
                    aria-live="polite"
                >
                    {values.length ? (
                        values.map(value => (
                            <span
                                key={value}
                                className="rounded border px-2 py-1 text-[12px] motion-safe:animate-pulse"
                                style={{
                                    borderColor: 'var(--term-blue)',
                                    color: 'var(--term-blue)',
                                }}
                            >
                                {value}
                            </span>
                        ))
                    ) : (
                        <span
                            className="text-[12px]"
                            style={{ color: 'var(--paper-faint)' }}
                        >
                            empty
                        </span>
                    )}
                </div>
                <p
                    className="text-[12px] leading-5"
                    style={{ color: 'var(--paper-muted)' }}
                >
                    {current
                        ? current.args.length
                            ? `Read ${current.args.join(' and ')}; add each name to the set.`
                            : 'const 100 is a literal, not an argument, so the set stays empty.'
                        : 'Start the scan. Each instruction contributes only its named arguments.'}
                </p>
            </aside>
        </div>
    );
};

const Unused = ({ step }: { step: number }) => (
    <div className="grid gap-4 sm:grid-cols-[1.25fr_.75fr]">
        <Code rows={UNUSED} step={step} />
        <aside
            className="grid content-center gap-3 rounded-[4px] border p-3"
            style={{ borderColor: 'var(--paper-line)' }}
        >
            <Label>used values</Label>
            <div
                className="flex flex-wrap gap-2"
                style={{ fontFamily: 'var(--font-mono)' }}
            >
                {['a', 'b', 'sum'].map(value => (
                    <span
                        key={value}
                        className="rounded border px-2 py-1 text-[12px]"
                        style={{
                            borderColor: 'var(--term-blue)',
                            color: 'var(--term-blue)',
                        }}
                    >
                        {value}
                    </span>
                ))}
            </div>
            <p
                className="text-[12px] leading-5"
                style={{ color: 'var(--paper-muted)' }}
            >
                {step === 0
                    ? 'First collect every value consumed as an argument.'
                    : step === 1
                      ? 'c has no consumer, so it can disappear.'
                      : 'd has no consumer either. print stays: it has an observable effect.'}
            </p>
        </aside>
    </div>
);

const FixedPoint = ({ step }: { step: number }) => (
    <div className="grid gap-4 sm:grid-cols-[1.25fr_.75fr]">
        <Code rows={FIXED_POINT} step={step} numbered />
        <aside
            className="grid content-center gap-3 rounded-[4px] border p-3"
            style={{ borderColor: 'var(--paper-line)' }}
        >
            <Label>{`pass ${step === 0 ? 'ready' : step}`}</Label>
            <p
                className="text-[12px] leading-5"
                style={{ color: 'var(--paper-muted)' }}
            >
                {step === 0
                    ? 'The first scan sees t3 as unused.'
                    : step === 1
                      ? 'Now t2 has no consumer.'
                      : step === 2
                        ? 'Then t1 becomes unused.'
                        : step === 3
                          ? 'Finally, x is only feeding dead work.'
                          : 'Only the result and its print remain. The pass reached a fixed point.'}
            </p>
        </aside>
    </div>
);

const LlvmWorklist = ({ step }: { step: number }) => {
    const worklist = step < 3 ? [] : step === 3 ? ['t2'] : ['t1', 'x'];
    return (
        <div className="grid gap-4 sm:grid-cols-[1.1fr_.9fr]">
            <div
                className="grid gap-2 rounded-[4px] border p-3"
                style={{ borderColor: 'var(--paper-line)' }}
            >
                <Label>instruction being considered</Label>
                <div
                    className="rounded-[3px] border px-3 py-2 text-[13px]"
                    style={{
                        borderColor:
                            step >= 2
                                ? 'var(--term-red)'
                                : 'var(--paper-line-strong)',
                        color:
                            step >= 2
                                ? 'var(--term-red)'
                                : 'var(--paper-bright)',
                        fontFamily: 'var(--font-mono)',
                        transition: 'color 220ms, border-color 220ms',
                    }}
                >
                    {step < 2
                        ? 't3 = sub t2, t1'
                        : step === 2
                          ? 't3 = sub t2, t1  → delete'
                          : 't3 deleted'}
                </div>
                <p
                    className="min-h-10 text-[12px] leading-5"
                    style={{ color: 'var(--paper-muted)' }}
                    aria-live="polite"
                >
                    {LLVM_STEPS[Math.max(0, step - 1)] ?? LLVM_STEPS[0]}
                </p>
            </div>
            <div
                className="rounded-[4px] border p-3"
                style={{ borderColor: 'var(--paper-line)' }}
            >
                <Label>worklist</Label>
                <div className="mt-3 flex min-h-12 flex-wrap content-start gap-2">
                    {worklist.length ? (
                        worklist.map(item => (
                            <span
                                key={item}
                                className="rounded border px-2 py-1 text-[12px] motion-safe:animate-pulse"
                                style={{
                                    borderColor: 'var(--term-amber)',
                                    color: 'var(--term-amber)',
                                    fontFamily: 'var(--font-mono)',
                                }}
                            >
                                {item}
                            </span>
                        ))
                    ) : (
                        <span
                            className="text-[12px]"
                            style={{ color: 'var(--paper-faint)' }}
                        >
                            empty
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

const Code = ({
    rows,
    step,
    numbered = false,
}: {
    rows: { line: string; reason?: string; removedAt?: number }[];
    step: number;
    numbered?: boolean;
}) => (
    <div
        className="overflow-hidden rounded-[4px] border"
        style={{ borderColor: 'var(--paper-line)' }}
    >
        {rows.map((row, index) => {
            const removed =
                row.removedAt !== undefined && step >= row.removedAt;
            return (
                <div
                    key={row.line}
                    className="grid grid-cols-[2.25rem_1fr] border-b px-3 py-2 last:border-b-0"
                    style={{
                        borderColor: 'var(--paper-line)',
                        opacity: removed ? 0.45 : 1,
                        background: removed
                            ? 'color-mix(in oklab, var(--term-red) 8%, transparent)'
                            : 'transparent',
                        transition: 'opacity 260ms, background 260ms',
                    }}
                >
                    <span
                        className="text-[12px]"
                        style={{
                            color: 'var(--paper-faint)',
                            fontFamily: 'var(--font-mono)',
                        }}
                    >
                        {numbered
                            ? index + 2
                            : String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]"
                        style={{ fontFamily: 'var(--font-mono)' }}
                    >
                        <span
                            style={{
                                color: removed
                                    ? 'var(--term-red)'
                                    : 'var(--paper-bright)',
                                textDecoration: removed
                                    ? 'line-through'
                                    : 'none',
                                textDecorationThickness: removed
                                    ? '2px'
                                    : undefined,
                            }}
                        >
                            {row.line}
                        </span>
                        <span
                            style={{
                                color: removed
                                    ? 'var(--term-red)'
                                    : 'var(--paper-faint)',
                                fontFamily: 'var(--font-sans)',
                            }}
                        >
                            {removed ? 'removed' : row.reason}
                        </span>
                    </span>
                </div>
            );
        })}
    </div>
);

const Label = ({ children }: { children: string }) => (
    <span
        className="text-[11px] uppercase tracking-[0.14em]"
        style={{ color: 'var(--paper-faint)', fontFamily: 'var(--font-mono)' }}
    >
        {children}
    </span>
);
