import Image from 'next/image';
import styles from './phone-artwork.module.css';

export type Screen = 'welcome' | 'map' | 'report' | 'account';
interface Props { screen: Screen; show: (screen: Screen) => void }

export function PhoneDemo({screen,show}: Props) {
  if (screen === 'welcome') return <>
    <Image src="/screenshots/vietflood-welcome.png" alt="Màn hình chào mừng của ứng dụng VietFlood" width={1320} height={2868} unoptimized loading="eager" draggable={false} />
    <button className={styles.start} aria-label="Bắt đầu dùng thử" onClick={() => show('map')} />
    <button className={styles.account} aria-label="Tạo tài khoản — xem hướng dẫn" onClick={() => show('account')} />
  </>;
  return <div className={styles.app}>
    <div className={styles.status}>09:41 <i /> 100%</div>
    <div className={styles.bar}>
      <button onClick={() => show(screen === 'report' ? 'map' : 'welcome')}>‹ Quay lại</button>
      <strong>BẢN THỬ</strong>
    </div>
    {screen === 'account' ? <>
      <h3>Tài khoản VietFlood</h3>
      <p>Bạn không cần tài khoản để dùng thử. Để đăng ký thật, chọn “Tạo tài khoản” trên trang web.</p>
      <button className={styles.primary} onClick={() => show('map')}>Khám phá bản đồ</button>
    </> : <>
      <h3>{screen === 'map' ? 'Bản đồ ngập' : 'Đường ven sông'}</h3>
      <button className={styles.map} aria-label={screen === 'map' ? 'Mở điểm ngập' : 'Trở lại bản đồ'} onClick={() => show(screen === 'map' ? 'report' : 'map')}>
        <svg viewBox="0 0 260 190" aria-hidden="true">
          <rect width="260" height="190" fill="#deeee3" />
          <path d="M0 57L260 136M0 150L230 0M40 0L160 190M215 0L161 190M0 100H260" stroke="white" strokeWidth="10" />
          <path d="M-5 190C180 172 68 1 268 36" fill="none" stroke="#62bde7" strokeWidth="34" />
          <circle cx="164" cy="101" r="20" fill="#d8522328"/><circle cx="164" cy="101" r="10" stroke="white" strokeWidth="4" fill="#c63f12" />
        </svg>
      </button>
      <p>Dữ liệu minh họa · Không trực tiếp</p>
      {screen === 'map' ? <button className={styles.primary} onClick={() => show('report')}>Xem báo cáo mẫu ›</button> : <>
        <strong>Chờ xác minh</strong>
        <p>Nước ngập một phần mặt đường gần cầu. Người dân đã gửi ảnh hiện trường.</p>
        <button className={styles.primary} onClick={() => show('map')}>Về bản đồ</button>
      </>}
    </>}
  </div>;
}
