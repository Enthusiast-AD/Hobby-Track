import { GoogleLogin } from "@react-oauth/google";
import { toast } from "react-hot-toast";
import { apiRequest } from "../lib/api";

export default function GoogleLoginButton({ onLoginSuccess }) {
    const handleSuccess = async (credentialResponse) => {
        const idToken = credentialResponse?.credential;
        if (!idToken) {
            toast.error("Google sign-in failed");
            return;
        }

        try {
            const data = await apiRequest("/auth/google", {
                method: "POST",
                body: { idToken },
                auth: false,
            });
            onLoginSuccess(data);
        } catch (err) {
            toast.error(err.message || "Google sign-in failed");
        }
    };

    return (
        <div className="flex justify-center">
            <GoogleLogin
                onSuccess={handleSuccess}
                onError={() => {
                    toast.error("Google sign-in failed");
                }}
                theme="filled_black"
                shape="pill"
            />
        </div>
    );
}
