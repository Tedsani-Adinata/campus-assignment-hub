import { Link, useLocation, useNavigate, type LinkProps } from 'react-router-dom';

export const returnViewKey = (url: string) => `akademika:return-view:${url}`;

/** Keep the originating list available when opening an assignment. */
export function TaskContextLink({ onClick, ...props }: LinkProps) {
  const location = useLocation();
  const navigate = useNavigate();
  return <Link {...props} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target === '_blank' || typeof props.to !== 'string' || !props.to.startsWith('/mahasiswa/tugas/')) return;
    const returnTo = location.pathname + location.search;
    const returnLabel = location.pathname.startsWith('/kelas/') ? 'Kembali ke kelas'
      : location.pathname.includes('notifikasi') ? 'Kembali ke notifikasi' : 'Kembali ke daftar tugas';
    try {
      sessionStorage.setItem(returnViewKey(returnTo), JSON.stringify({ scrollY: window.scrollY, href: props.to }));
    } catch { /* Navigation still works when browser storage is unavailable. */ }
    event.preventDefault();
    navigate(props.to, { state: { returnTo, returnLabel } });
  }} />;
}
