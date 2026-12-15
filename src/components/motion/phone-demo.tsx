import Image from 'next/image';
import { MapIcon, MapPinIcon, PlusIcon, UserIcon, ChatBubbleLeftIcon, Cog6ToothIcon } from '@heroicons/react/24/outline';
import styles from './phone-artwork.module.css';

// Mirrors AppNavigator's resident routes, with Reports promoted by AppBottomTabBar.
const tabs = [
  ['map','Bản đồ',MapIcon], ['tracking','Theo dõi',MapPinIcon], ['reports','Tạo báo cáo',PlusIcon],
  ['profile','Cá nhân',UserIcon], ['chat','Trợ lý',ChatBubbleLeftIcon],
] as const;
const titles = {
  login:'Cổng đăng nhập', register:'Đăng ký tài khoản', profile:'Hồ sơ', settings:'Cài đặt',
  map:'Bản đồ', tracking:'Theo dõi trực tiếp', reports:'Báo cáo', detail:'Chi tiết báo cáo', chat:'Trợ lý',
};
export type Screen = 'welcome' | keyof typeof titles;
export const initialDemo = { sharing:false, sent:false, answered:false, remember:false, registered:false };
interface Props {
  screen: Screen;
  show: (screen: Screen) => void;
  sample: typeof initialDemo;
  update: (patch: Partial<typeof initialDemo>) => void;
}
const back = { login:'welcome', register:'login', settings:'profile', detail:'reports' } as const;

export function PhoneDemo({screen,show,sample,update}: Props) {
  if (screen === 'welcome') return <>
    <Image src="/screenshots/vietflood-welcome.png" alt="Màn hình chào mừng của ứng dụng VietFlood" width={1320} height={2868} unoptimized loading="eager" draggable={false} />
    <button className={styles.start} aria-label="Bắt đầu dùng thử" onClick={() => show('login')} />
    <button className={styles.account} aria-label="Tạo tài khoản mẫu" onClick={() => show('register')} />
  </>;
  const previous = back[screen as keyof typeof back];
  const register = screen === 'register';
  const auth = register || screen === 'login';
  const map = <div className={styles.map}><svg viewBox="0 0 260 190" aria-hidden="true">
          <rect width="260" height="190" fill="#deeee3" />
          <path d="M0 57L260 136M0 150L230 0M40 0L160 190M215 0L161 190M0 100H260" stroke="white" strokeWidth="10" />
          <path d="M-5 190C180 172 68 1 268 36" fill="none" stroke="#62bde7" strokeWidth="34" />
          <circle cx="164" cy="101" r="20" fill="#d8522328"/><circle cx="164" cy="101" r="10" stroke="white" strokeWidth="4" fill="#c63f12" />
        </svg></div>;
  return <div className={styles.app} data-demo-screen={screen}>
    <div className={styles.status}>09:41 <i /> 100%</div>
    <div className={styles.bar}>
      {previous ? <button onClick={()=>show(previous)}>‹ Quay lại</button> : <strong>VietFlood</strong>}
      <span>Dữ liệu mẫu</span>
      {screen === 'profile' && <button aria-label="Cài đặt" onClick={()=>show('settings')}><Cog6ToothIcon width={22}/></button>}
    </div>
    <div className={styles.body} key={screen}>
      <h3 aria-live="polite">{titles[screen]}</h3>
      {auth && <>
        <p>{sample.registered && !register ? 'Tạo tài khoản mẫu thành công.' : 'Dùng thử với thông tin có sẵn. Không cần mật khẩu thật.'}</p>
        <dl className={styles.card}>
          {register && <><dt>Họ và tên</dt><dd>Minh An</dd><dt>Email</dt><dd>an@example.org</dd></>}
          <dt>Tên đăng nhập</dt><dd>minh_an_demo</dd>
          <dt>Mật khẩu</dt><dd>••••••••</dd>
          {register && <><dt>Xác nhận mật khẩu</dt><dd>••••••••</dd></>}
        </dl>
        {!register && <button role="switch" aria-checked={sample.remember} onClick={()=>update({remember:!sample.remember})}>
          Lưu phiên đăng nhập · {sample.remember?'Bật':'Tắt'}
        </button>}
        <button className={styles.primary} onClick={()=>{
          if (register) update({registered:true});
          show(register?'login':'profile');
        }}>{register?'Tạo tài khoản':'Đăng nhập'}</button>
        <button className={styles.secondary} onClick={()=>show(register?'login':'register')}>{register?'Đăng nhập':'Đăng ký'}</button>
      </>}
      {screen==='profile' && <>
        <div className={styles.identity}>Chào mừng trở lại<strong>Minh An</strong>Người dân</div>
        <button className={styles.card} onClick={()=>show('reports')}>Báo cáo của tôi · {sample.sent?2:1} ›</button>
        <h4>Trạng thái báo cáo</h4>
        <p>Chờ xử lý · {sample.sent?1:0}</p><p>Đã xác minh · 1</p>
      </>}
      {screen==='settings' && <>
        <div className={styles.card}>Hồ sơ của tôi · Minh An</div>
        <p>Thông tin mẫu chỉ hiển thị trong bản dùng thử này.</p>
        <button className={styles.primary} onClick={()=>show('welcome')}>Đăng xuất</button>
      </>}
      {screen==='map' && <>
        {map}<p>Bản đồ minh họa · Không phải vị trí thực.</p>
        <button className={styles.primary} onClick={()=>show('reports')}>Danh sách báo cáo</button>
      </>}
      {screen==='tracking' && <>
        {map}<p role="status">{sample.sharing?'Đang mô phỏng chia sẻ vị trí.':'Chưa chia sẻ vị trí.'} Không sử dụng GPS.</p>
        <button className={styles.primary} onClick={()=>update({sharing:!sample.sharing})}>{sample.sharing?'Dừng chia sẻ':'Bắt đầu chia sẻ'}</button>
      </>}
      {screen==='reports' && <>
        <h4>Tổng quan · {sample.sent?2:1}</h4>
        <p>Danh sách báo cáo</p>
        {sample.sent && <div className={styles.card} role="status">Ngập gần cầu · Chờ xử lý</div>}
        <button className={styles.card} onClick={()=>show('detail')}>Đường ven sông · Đã xác minh ›</button>
        {!sample.sent && <><p>Ví dụ: Ngập gần cầu. Báo cáo này không được gửi đến đội ứng cứu.</p>
          <button className={styles.primary} onClick={()=>update({sent:true})}>Gửi báo cáo mẫu</button></>}
      </>}
      {screen==='detail' && <>{map}<h4>Đường ven sông</h4><p>Đã xác minh</p><p>Nước ngập một phần mặt đường gần cầu.</p></>}
      {screen==='chat' && <>
        <p>Cuộc trò chuyện mẫu</p>
        <button className={styles.card} onClick={()=>update({answered:true})}>Cách gửi báo cáo?</button>
        {sample.answered && <p role="status">Chọn dấu + ở giữa thanh điều hướng để mở Báo cáo. Trong bản thử, chọn “Gửi báo cáo mẫu”.</p>}
      </>}
    </div>
    {!auth && <div className={styles.tabs} role="group" aria-label="Điều hướng ứng dụng">
      {tabs.map(([id,label,Icon])=><button key={id} aria-label={label}
        aria-current={(screen==='detail'?'reports':screen==='settings'?'profile':screen)===id?'page':undefined}
        onClick={()=>show(id)}><Icon width={21}/>{id!=='reports' && label}</button>)}
    </div>}
  </div>;
}
