"use client";

import { useState } from "react";
import { Icon } from "./icon";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">;

/** Kolom password dengan tombol mata untuk menampilkan / menyembunyikan isinya. */
export function PasswordInput(props: Props) {
  const [lihat, setLihat] = useState(false);
  return (
    <span className="pw">
      <input {...props} type={lihat ? "text" : "password"} />
      <button
        type="button"
        className="pw-btn"
        onClick={() => setLihat((v) => !v)}
        aria-label={lihat ? "Sembunyikan password" : "Lihat password"}
        aria-pressed={lihat}
        title={lihat ? "Sembunyikan password" : "Lihat password"}
      >
        <Icon name={lihat ? "eyeOff" : "eye"} size={20} />
      </button>
    </span>
  );
}
