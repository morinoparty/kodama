/**
 * クライアントから来た値を URL のパスの 1 段として埋め込む。
 * `.` と `..` は encodeURIComponent を素通りして別のパスに化けるので弾く
 */
export const segment = (value: string | number): string => {
    const text = String(value);
    if (text === "" || text === "." || text === "..") {
        throw new Error(`不正な値です: ${text}`);
    }
    return encodeURIComponent(text);
};
