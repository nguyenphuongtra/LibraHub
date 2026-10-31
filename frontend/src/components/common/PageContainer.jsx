export default function PageContainer({ as: Component = 'div', className = '', children }) {
  return <Component className={['lh-container',className].filter(Boolean).join(' ')}>{children}</Component>;
}
