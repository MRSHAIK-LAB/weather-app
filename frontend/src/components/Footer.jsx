import React from "react";

export const PM_ACCELERATOR_TEXT =
  "Product Manager Accelerator is a mentoring and training program, led by Dr. Nancy Li, that guides people into product management, with a special focus on building web-based GenAI products. It combines mentorship with hands-on experience in cutting-edge technologies, and shares free training content on YouTube (youtube.com/c/drnancyli) and Instagram (@drnancyli).";

export const PM_ACCELERATOR_LINKEDIN =
  "https://www.linkedin.com/school/pmaccelerator/";

export default function Footer({ onOpenAbout }) {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div style={{ maxWidth: "740px" }}>
          <p style={{ margin: "0 0 6px", fontWeight: 700, color: "var(--text-primary)" }}>
            About PM Accelerator
          </p>
          <p style={{ margin: "0 0 8px" }}>{PM_ACCELERATOR_TEXT}</p>
          <p style={{ margin: 0 }}>
            LinkedIn:{" "}
            <a
              href={PM_ACCELERATOR_LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
            >
              Product Manager Accelerator
            </a>{" "}
            &bull;{" "}
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: "2px 8px", marginLeft: 4 }}
              onClick={onOpenAbout}
            >
              View Details
            </button>
          </p>
        </div>
        <div style={{ textAlign: "left" }}>
          <p style={{ margin: "0 0 4px", fontWeight: 700, color: "var(--text-primary)" }}>
            Developer: SHAIK CHARAN
          </p>
          <p style={{ margin: 0, fontSize: "0.8rem" }}>
            PM Accelerator Tech Assessment 1 &amp; 2 (Full Stack)
          </p>
        </div>
      </div>
    </footer>
  );
}
