import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { FaFacebook } from "react-icons/fa";
import { ClipLoader } from "react-spinners";
import { toast } from "react-toastify";
import { useSupabase } from "../hooks/useSupabase";
import useCartContext from "../hooks/useCartContext";
import { siteUrl } from "../config";

const SignUpPage = () => {
  const { session, supabase } = useSupabase();
  const { syncOnSignIn } = useCartContext();
  const navigate = useNavigate();
  const location = useLocation();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"" | "male" | "female">("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (session) {
      navigate(location.state?.from ?? "/");
    }
  }, [session, navigate, location.state]);

  const handleOAuthSignUp = async (provider: "google" | "facebook") => {
    setErrorMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: siteUrl,
      },
    });
    if (error) {
      setErrorMsg(error.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Full name is required.");
      return;
    }
    if (!username.trim() || username.trim().length < 3) {
      setErrorMsg("Username must be at least 3 characters.");
      return;
    }
    if (!phone.trim() || !/^[0-9]{9,15}$/.test(phone.trim())) {
      setErrorMsg(
        "Phone number must contain only numbers (9–15 digits, e.g. 0911223344)."
      );
      return;
    }
    if (gender !== "male" && gender !== "female") {
      setErrorMsg("Please select your gender (Male or Female).");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Email address is required.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: siteUrl,
          data: {
            full_name: fullName.trim(),
            username: username.trim(),
            phone: phone.trim(),
            gender,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        toast.success("Account created successfully!");
        await syncOnSignIn();
        navigate(location.state?.from ?? "/");
      } else {
        setSuccessMsg(
          "Account created! Please check your email inbox to confirm your account before signing in."
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md px-6 py-7 bg-white border border-gray-200 rounded-xl shadow-md">
      <h1 className="mb-1 text-2xl font-bold text-center text-gray-900">
        Create an Account
      </h1>
      <p className="mb-5 text-xs text-center text-gray-500">
        Fill in your details below to start shopping
      </p>

      {/* Social OAuth Buttons */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => handleOAuthSignUp("google")}
          className="flex items-center justify-center w-full gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          <FcGoogle size={18} />
          <span>Sign up with Google</span>
        </button>
        <button
          type="button"
          onClick={() => handleOAuthSignUp("facebook")}
          className="flex items-center justify-center w-full gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          <FaFacebook size={18} className="text-blue-600" />
          <span>Sign up with Facebook</span>
        </button>
      </div>

      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-gray-400">or sign up with email</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
        <div>
          <label className="block mb-1 text-gray-600">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Abebe Kebede"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md outline-none focus:border-orange-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block mb-1 text-gray-600">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="abebe_k"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-600">Phone Number</label>
            <input
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={15}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="0911223344"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block mb-1 text-gray-600">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-600">Gender</label>
            <select
              value={gender}
              onChange={(e) =>
                setGender(e.target.value as "" | "male" | "female")
              }
              required
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md outline-none focus:border-orange-500"
            >
              <option value="" disabled>
                Select gender
              </option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block mb-1 text-gray-600">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 characters"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-600">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="p-2.5 text-xs text-red-600 bg-red-50 border border-red-200 rounded-md">
            {errorMsg}
          </p>
        )}

        {successMsg && (
          <p className="p-2.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md">
            {successMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="relative flex items-center justify-center w-full py-2.5 mt-2 font-semibold text-white bg-orange-600 rounded-md hover:bg-orange-500 transition-colors disabled:opacity-60"
        >
          {submitting && (
            <ClipLoader size={16} color="white" className="mr-2" />
          )}
          {submitting ? "Creating Account..." : "Sign Up"}
        </button>
      </form>

      <p className="mt-4 text-xs text-center text-gray-500">
        Already have an account?{" "}
        <Link
          to="/sign-in"
          state={location.state}
          className="font-semibold text-orange-600 underline hover:text-orange-500"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default SignUpPage;
