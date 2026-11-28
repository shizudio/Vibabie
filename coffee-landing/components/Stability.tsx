import { useState } from 'react';
import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { lerp, seg } from '../lib/math';
import { Still } from './Still';
import styles from './Stability.module.css';

const MIN = 28;
const MAX = 85;

/** Same beans, different days: drag the (example) humidity and the grind follows. Direct manipulation, no pinned scroll. */
export function Stability() {
  const t = useT();
  const [humidity, setHumidity] = useState(MIN);
  const st = seg(humidity, MIN, MAX);
  const grind = Math.round(lerp(15, 12, st));
  return (
    <section data-screen-label="Stability" className={styles.section}>
      <div className={styles.head}>
        <span data-reveal="0" data-reveal-kind="fade" className={styles.eyebrow}><T v={l('Scenario 04 · Changing conditions', '场景 04 · 环境变化')} /></span>
        <h2 data-reveal="1" className={styles.h2}><T v={l('The same beans, on different days.', '同一批豆子，不同的日子。')} /></h2>
        <p data-reveal="2" data-reveal-kind="fade" className={styles.p}>
          <T
            v={l(
              'The machine notices changes in the environment and grinding behavior and readjusts its parameters, reducing extraction drift for the same batch of beans on different days.',
              '机器察觉环境及研磨表现的变化并重新调整参数，以减少同一批豆子在不同日期出现的萃取偏差。',
            )}
          />
        </p>
      </div>
      <div className={styles.pair}>
        <div className={styles.col} style={{ opacity: 1 - st * 0.6 }}>
          <div className={styles.img}>
            <Still name="grounds-fine" alt={l('Heated northern winter room: macro illustration of grounds after the grind was set finer', '北方冬季暖气房：研磨调细后的咖啡粉微距示意图')} sizes="(max-width: 734px) 50vw, 400px" className={styles.cover} />
          </div>
          <span><T v={l('Heated northern winter room', '北方冬季暖气房')} /></span>
        </div>
        <div className={styles.col} style={{ opacity: 0.4 + st * 0.6 }}>
          <div className={styles.img}>
            <Still name="grounds-coarse" alt={l('Humid southern rainy season: macro illustration of grounds after the grind was set coarser', '南方梅雨季：研磨调粗后的咖啡粉微距示意图')} sizes="(max-width: 734px) 50vw, 400px" className={styles.cover} />
          </div>
          <span><T v={l('Humid southern rainy season', '南方梅雨季')} /></span>
        </div>
      </div>
      <div className={styles.meter}>
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={1}
          value={humidity}
          onChange={(e) => setHumidity(Number(e.target.value))}
          aria-label={t(l('Relative humidity (example)', '相对湿度（示例）'))}
          aria-valuetext={t(l(`Relative humidity ${humidity}%, grind ${grind} steps`, `相对湿度 ${humidity}%，研磨 ${grind} 档`))}
          className={styles.range}
          style={{ ['--pct' as string]: `${st * 100}%` }}
        />
        <div className={styles.readout}>
          <span><T v={l('Relative humidity', '相对湿度')} /> <b>{humidity}%</b></span>
          <span><T v={l('Grind', '研磨')} /> <b>{grind}</b> <T v={l('steps', '档')} /></span>
          <span className={styles.example}><T v={l('Example values', '示例数值')} /></span>
        </div>
      </div>
    </section>
  );
}
