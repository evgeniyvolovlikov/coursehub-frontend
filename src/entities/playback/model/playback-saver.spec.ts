import { describe, expect, it } from 'vitest';

import { PlaybackSample, PlaybackSaver } from './playback-saver';

interface Sent {
    sample: PlaybackSample;
    keepalive: boolean;
}

const sample = (lessonId: string, positionSeconds: number): PlaybackSample => ({
    lessonId,
    positionSeconds,
    durationSeconds: 600,
});

const setup = (): { saver: PlaybackSaver; sent: Sent[]; tick: (ms: number) => void } => {
    let clock = 0;
    const sent: Sent[] = [];
    const saver = new PlaybackSaver(
        (item, keepalive) => sent.push({ sample: item, keepalive }),
        () => clock,
        15_000,
    );
    return { saver, sent, tick: (ms) => (clock += ms) };
};

describe('PlaybackSaver', () => {
    it('первая точка урока уходит сразу, дальше — не чаще раза в 15 с', () => {
        const { saver, sent, tick } = setup();
        saver.report(sample('a', 5));
        tick(5_000);
        saver.report(sample('a', 10));
        tick(5_000);
        saver.report(sample('a', 15));
        expect(sent.map((item) => item.sample.positionSeconds)).toEqual([5]);
        tick(5_000);
        saver.report(sample('a', 20));
        expect(sent.map((item) => item.sample.positionSeconds)).toEqual([5, 20]);
    });

    it('пауза отправляет сразу', () => {
        const { saver, sent, tick } = setup();
        saver.report(sample('a', 5));
        tick(2_000);
        saver.report(sample('a', 7), true);
        expect(sent).toHaveLength(2);
    });

    it('уход со страницы досылает последнюю точку с keepalive', () => {
        const { saver, sent, tick } = setup();
        saver.report(sample('a', 5));
        tick(5_000);
        saver.report(sample('a', 10));
        saver.flush(true);
        expect(sent[1]).toEqual({ sample: sample('a', 10), keepalive: true });
        saver.flush(true);
        expect(sent).toHaveLength(2);
    });

    it('смена урока не теряет неотправленную точку прошлого', () => {
        const { saver, sent, tick } = setup();
        saver.report(sample('a', 5));
        tick(5_000);
        saver.report(sample('a', 10));
        saver.report(sample('b', 30));
        expect(
            sent.map((item) => `${item.sample.lessonId}:${item.sample.positionSeconds}`),
        ).toEqual(['a:5', 'a:10', 'b:30']);
    });

    it('та же позиция повторно не отправляется', () => {
        const { saver, sent, tick } = setup();
        saver.report(sample('a', 40), true);
        tick(1_000);
        saver.report(sample('a', 40.4), true);
        expect(sent).toHaveLength(1);
    });
});
