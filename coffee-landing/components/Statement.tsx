import { l, T } from '../i18n/t';
import styles from './Statement.module.css';

export function Statement() {
  return (
    <section id="statement" data-screen-label="01 Statement" aria-labelledby="s01" className={styles.section}>
      <div data-reveal="0" className={styles.head}>
        <span className={styles.eyebrow}><T v={l('01 · Design Statement', '01 · 设计陈述')} /></span>
        <h2 id="s01" className={styles.h2}><T v={l('Design Overview', '设计概述')} /></h2>
      </div>
      <div data-reveal="1" className={styles.body}>
        <p className={styles.lead}><T v={l('A smart semi-automatic coffee machine for home coffee beginners.', '一款面向家庭咖啡初学者的智能半自动咖啡机。')} /></p>
        <p>
          <T
            v={l(
              'It combines external conditions with the physical state of the beans, analyzes what may affect extraction, and automatically adjusts grind size, dose, water temperature and extraction parameters to make everyday coffee more consistent.',
              '它能够结合外部环境与咖啡豆自身的物理状态，分析可能影响萃取的因素，并自动调整研磨粗细、粉量、水温及萃取参数，以提高日常咖啡制作的稳定性。',
            )}
          />
        </p>
        <p>
          <T
            v={l(
              'Unlike traditional fully automatic machines, this product does not try to replace the person. It redraws the split of responsibility between person and machine:',
              '不同于传统全自动咖啡机，本产品并不试图完全取代人的参与，而是重新划分人与机器的职责：',
            )}
          />
        </p>
        <div className={styles.roles}>
          <div className={styles.machine}>
            <b><T v={l('The machine makes the technical calls', '机器负责技术判断')} /></b>
            <span><T v={l('Senses the environment, reads the state of the beans and adjusts brewing parameters to reduce uncertainty.', '感知环境、分析豆子状态、调整冲煮参数，减少不确定性。')} /></span>
          </div>
          <div className={styles.human}>
            <b><T v={l('The person owns experience and preference', '人负责体验与偏好')} /></b>
            <span>
              <T
                v={l(
                  'Chooses the brewing method, takes part in making the coffee, tastes it, and builds their own flavor preferences through simple feedback.',
                  '选择冲煮方式、参与制作过程、品尝咖啡，并通过简单反馈逐渐建立自己的风味偏好。',
                )}
              />
            </span>
          </div>
        </div>
        <p>
          <T
            v={l(
              'Besides espresso, it can also work as a standalone smart grinder, preparing grounds for pour-over, French press and other brewing methods.',
              '除了意式浓缩咖啡，产品还能够作为独立智能磨豆机使用，为手冲、法压壶等不同冲煮方式准备咖啡粉。',
            )}
          />
        </p>
        <p>
          <T
            v={l(
              'The product lets beginners make a good cup easily and consistently without first mastering complex coffee knowledge, while keeping the pleasure of brewing by hand.',
              '产品希望让初学者不必先掌握复杂的咖啡知识，也能轻松、稳定地制作一杯好咖啡，同时保留手工冲煮的乐趣。',
            )}
          />
        </p>
      </div>
    </section>
  );
}
