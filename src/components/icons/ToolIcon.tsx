import type { IconType } from "react-icons";
import {
  HiOutlineArrowsRightLeft,
  HiOutlineDocumentDuplicate,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineHashtag,
  HiOutlineIdentification,
  HiOutlineKey,
  HiOutlineMicrophone,
  HiOutlinePhoto,
  HiOutlineQrCode,
  HiOutlineScissors,
  HiOutlineTableCells,
  HiOutlineUserCircle,
  HiOutlineArrowsPointingIn,
  HiOutlineArrowsPointingOut,
  HiOutlineArrowDownTray,
  HiOutlineDocumentArrowDown,
  HiOutlineSquares2X2,
} from "react-icons/hi2";
import type { ToolIconKey } from "@/config/tools-registry";

export const REACT_TOOL_ICON_MAP: Record<ToolIconKey, IconType> = {
  "file-text": HiOutlineDocumentText,
  mic: HiOutlineMicrophone,
  transfer: HiOutlineArrowsRightLeft,
  merge: HiOutlineDocumentDuplicate,
  split: HiOutlineScissors,
  minimize: HiOutlineArrowsPointingIn,
  "image-pdf": HiOutlinePhoto,
  "pdf-image": HiOutlineSquares2X2,
  "mail-doc": HiOutlineEnvelope,
  "id-card": HiOutlineIdentification,
  "user-square": HiOutlineUserCircle,
  resize: HiOutlineArrowsPointingOut,
  "image-compress": HiOutlineArrowDownTray,
  "sheet-in": HiOutlineTableCells,
  "sheet-out": HiOutlineDocumentArrowDown,
  qr: HiOutlineQrCode,
  key: HiOutlineKey,
  hash: HiOutlineHashtag,
};

export function ToolIcon({
  iconKey,
  className = "h-4 w-4",
}: {
  iconKey: ToolIconKey;
  className?: string;
}) {
  const Icon = REACT_TOOL_ICON_MAP[iconKey] ?? HiOutlineDocumentText;
  return <Icon className={className} aria-hidden="true" />;
}
