// Bộ icon SVG dùng chung (không cần thêm thư viện). Mọi icon kế thừa màu từ `currentColor`.
function Svg({ size = 16, children, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const SearchIcon = (props) => (
  <Svg {...props}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>
);
export const ChevronDownIcon = (props) => (
  <Svg {...props}><path d="m6 9 6 6 6-6" /></Svg>
);
export const ChevronUpIcon = (props) => (
  <Svg {...props}><path d="m6 15 6-6 6 6" /></Svg>
);
export const ChevronLeftIcon = (props) => (
  <Svg {...props}><path d="m15 6-6 6 6 6" /></Svg>
);
export const ChevronRightIcon = (props) => (
  <Svg {...props}><path d="m9 6 6 6-6 6" /></Svg>
);
export const CloseIcon = (props) => (
  <Svg {...props}><path d="M18 6 6 18M6 6l12 12" /></Svg>
);
export const PlusIcon = (props) => (
  <Svg {...props}><path d="M12 5v14M5 12h14" /></Svg>
);
export const CheckIcon = (props) => (
  <Svg {...props}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>
);
export const BookOpenIcon = (props) => (
  <Svg {...props}>
    <path d="M12 6.5C9.5 4.8 6.8 4.5 3 5v13c4-.5 6.9-.1 9 1.6 2.1-1.7 5-2.1 9-1.6V5c-3.8-.5-6.5-.2-9 1.5Z" />
    <path d="M12 6.5v13" />
  </Svg>
);
export const StarIcon = ({ size = 14, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
    <path d="m12 2.8 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.7l-5.9 3.1 1.2-6.5L2.5 9.7l6.6-.9z" />
  </svg>
);
export const ArrowUpRightIcon = (props) => (
  <Svg {...props}><path d="M7 17 17 7M8 7h9v9" /></Svg>
);
export const GridIcon = (props) => (
  <Svg {...props}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
  </Svg>
);
export const ListIcon = (props) => (
  <Svg {...props}><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></Svg>
);
export const FilterIcon = (props) => (
  <Svg {...props}><path d="M4 5h16l-6.2 7.4V19l-3.6-1.8v-4.8z" /></Svg>
);
export const EditIcon = (props) => (
  <Svg {...props}><path d="m14 5 5 5M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" /><path d="M13.8 6.8 17.2 10" /></Svg>
);
export const ViewIcon = (props) => (
  <Svg {...props}><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.7" /></Svg>
);
export const DeleteIcon = (props) => (
  <Svg {...props}><path d="M4 7h16M10 11v6M14 11v6M5.5 7l.8 13h11.4l.8-13M9 7V4h6v3" /></Svg>
);
