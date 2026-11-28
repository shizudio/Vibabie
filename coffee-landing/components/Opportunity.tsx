import { useT } from '../i18n/lang';
import { l, T, type L } from '../i18n/t';
import styles from './Opportunity.module.css';
import { SectionHead } from './SectionHead';

type Item = readonly [L, boolean];
const auto: Item[] = [
  [l('Simple to use, fairly consistent', '操作简单，出品相对稳定'), true],
  [l('Grinds and extracts automatically', '自动完成研磨与萃取'), true],
  [l('Little user involvement', '用户参与感较弱'), false],
  [l('Parameter logic is not transparent', '参数调整逻辑不够透明'), false],
];
const semi: Item[] = [
  [l('Strong hands-on feel and involvement', '手工制作感与参与感强'), true],
  [l('The user controls the parameters', '用户主动控制参数'), true],
  [l('Requires knowing grinding, dosing and extraction', '需掌握研磨、粉量、萃取知识'), false],
  [l('Easily affected by environment, beans and experience', '易受环境、豆子与经验影响'), false],
];

function Card({ title, items }: { title: L; items: Item[] }) {
  return (
    <div className={styles.card}>
      <b><T v={title} /></b>
      <ul>
        {items.map(([t, strong]) => (
          <li key={t.en} className={strong ? undefined : styles.weak}><T v={t} /></li>
        ))}
      </ul>
    </div>
  );
}

export function Opportunity() {
  const t = useT();
  return (
    <section id="opportunity" data-screen-label="02 Opportunity" aria-labelledby="s02" className={styles.section}>
      <div className={styles.inner}>
        <SectionHead
          reveal
          id="s02"
          eyebrow={<T v={l('02 · Design Opportunity', '02 · 设计机会')} />}
          title={<T v={l('Two extremes of home coffee equipment.', '家用咖啡设备的两种极端。')} />}
          body={
            <T
              v={l(
                'Fully automatic machines trade involvement for consistency; traditional semi-automatics trade a knowledge barrier for control. Between the two lies an area that has not been fully explored.',
                '全自动设备以参与感换取稳定，传统半自动设备以知识门槛换取控制。两者之间，存在一个尚未被充分探索的区域。',
              )}
            />
          }
        />
        <div className={styles.grid}>
          <div
            data-reveal="3"
            role="img"
            aria-label={t(
              l(
                'Positioning map: the horizontal axis is user involvement, the vertical axis is consistency. Fully automatic machines sit at high consistency and low involvement, traditional semi-automatics at high involvement and low consistency, and SHIZUDIO in the area that offers both.',
                '定位图：横轴为用户参与感，纵轴为出品稳定性。全自动咖啡机位于高稳定低参与，传统半自动咖啡机位于高参与低稳定，SHIZUDIO 位于两者兼顾的区域。',
              ),
            )}
            className={styles.chart}
          >
            <div className={styles.plot}>
              <div className={styles.midV} />
              <div className={styles.midH} />
              <div className={styles.zone} />
              <div className={styles.pt} style={{ left: '20%', top: '22%' }}><span className={styles.dot} /><span className={styles.ptLabel}><T v={l('Fully automatic', '全自动咖啡机')} /></span></div>
              <div className={styles.pt} style={{ left: '80%', top: '76%' }}><span className={styles.dot} /><span className={styles.ptLabel}><T v={l('Traditional semi-automatic', '传统半自动')} /></span></div>
              <div className={styles.pt} style={{ left: '74%', top: '24%' }}><span className={styles.dotMain} /><span className={styles.ptMain}>SHIZUDIO</span></div>
              <span className={styles.axisX}><T v={l('User involvement →', '用户参与感 →')} /></span>
              <span className={styles.axisY}><T v={l('Consistency →', '出品稳定性 →')} /></span>
            </div>
          </div>
          <div data-reveal="4" className={styles.cards}>
            <Card title={l('Fully automatic machine', '全自动咖啡机')} items={auto} />
            <Card title={l('Traditional semi-automatic machine', '传统半自动咖啡机')} items={semi} />
            <div className={`${styles.card} ${styles.dark}`}>
              <b><T v={l('Design entry point: a third possibility', '设计切入点：第三种可能')} /></b>
              <p>
                <T
                  v={l(
                    'It does not just run preset parameters. It adjusts to the actual conditions of the day and explains those changes through simple interaction. Users do not need to understand complex parameters, yet gradually come to understand how coffee relates to environment, ingredients and method.',
                    '它不只是执行预设参数，而是根据当天的实际条件作出适当调整，并通过简洁的交互向用户解释这些变化。用户无需理解复杂参数，却能逐渐理解咖啡与环境、原料、制作方法之间的关系。',
                  )}
                />
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
