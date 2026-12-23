import type { Metadata } from 'next';
import SchoolExplorer from '@/components/pdp/SchoolExplorer';

export const metadata: Metadata = {
  title: 'THPT Phan Đình Phùng 3D – Ba Đình, Hà Nội | Architectural Explorer',
  description:
    'Mô hình 3D tương tác tái hiện trường THPT Phan Đình Phùng (30 Phan Đình Phùng, Ba Đình, Hà Nội) dựa trên ảnh thực tế và tư liệu kiến trúc.',
};

export default function PhanDinhPhungPage() {
  return <SchoolExplorer />;
}
