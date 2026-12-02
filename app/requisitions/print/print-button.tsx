"use client";

export function PrintButton() {
  return <button className="btn btn-primary" type="button" onClick={async () => {
    await document.fonts.ready;
    window.print();
  }}>พิมพ์ / บันทึก PDF</button>;
}
