import { l, T } from '../i18n/t';
import { scenes, traits } from '../data/users';
import { SectionHead } from './SectionHead';
import { Still } from './Still';
import styles from './Users.module.css';

export function Users() {
  return (
    <section id="users" data-screen-label="03 Users" aria-labelledby="s03" className={styles.section}>
      <SectionHead
        reveal
        id="s03"
        eyebrow={<T v={l('03 · Users and scenarios', '03 · 用户与场景')} />}
        title={<T v={l('Target users and scenarios', '目标用户与使用场景')} />}
        body={
          <T
            v={l(
              'Beginners and casual coffee lovers who want to make high-quality coffee at home but have not mastered professional brewing knowledge, or find the full process too fiddly.',
              '希望在家制作高品质咖啡，但尚未掌握专业冲煮知识，或认为全流程过于繁琐的初学者及轻度咖啡爱好者。',
            )}
          />
        }
      />
      <ul data-reveal="3" className={styles.traits}>
        {traits.map((t) => (
          <li key={t.en}><T v={t} /></li>
        ))}
      </ul>
      <div className={styles.scenes}>
        {scenes.map((sc) => (
          <article key={sc.id} data-reveal="4" className={styles.scene}>
            <div className={styles.media}>
              <Still name={sc.id} alt={sc.alt} sizes="(max-width: 734px) 100vw, 520px" className={styles.cover} />
            </div>
            <div className={styles.meta}>
              <span className={styles.n}><T v={sc.n} /></span>
              <span className={styles.mode}><T v={sc.mode} /></span>
            </div>
            <h3><T v={sc.title} /></h3>
            <p><T v={sc.body} /></p>
          </article>
        ))}
      </div>
    </section>
  );
}
