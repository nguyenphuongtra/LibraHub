import { Link } from 'react-router-dom';
import PageContainer from './PageContainer';
import EmptyState from './EmptyState';
export default function FeaturePlaceholder({ title }) {
  return <PageContainer><EmptyState title={title} description="Giao diện chức năng này sẽ được triển khai ở module tương ứng." action={<Link to="/books">Quay về danh mục sách</Link>} /></PageContainer>;
}
