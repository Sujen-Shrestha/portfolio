import { Icon } from "../common";
import * as A from "../../state/actions";

export default function PdfView() {
  return (
    <div className="pdf-view">
      <div className="pdf-toolbar">
        <Icon name="file-pdf" style={{ color: "#E5534B" }} />
        <span>resume.pdf · Sujen Shrestha, AI Engineer</span>
        <span className="spacer" />
        <button className="btn secondary tiny" onClick={() => A.openExternal("/resume.pdf")}>
          <Icon name="link-external" /> Open in New Tab
        </button>
        <button className="btn primary tiny" onClick={A.downloadResume}>
          <Icon name="cloud-download" /> Download
        </button>
      </div>
      <object data="/resume.pdf#view=FitH" type="application/pdf" className="pdf-frame" aria-label="Resume PDF">
        <div className="pdf-fallback">
          <Icon name="file-pdf" />
          <p>Your browser can't show PDFs inline.</p>
          <button className="btn primary" onClick={A.downloadResume}>Download resume.pdf</button>
        </div>
      </object>
    </div>
  );
}
