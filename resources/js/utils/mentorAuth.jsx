import { getUser, isLoggedIn } from "./auth";
import { getMentor } from "./mentorData";

export const getRole = () => {
  if (!isLoggedIn()) return null;
  return getUser()?.role ?? null;
};

export const getCurrentMentor = () => {
  const user = getUser();
  if (!user || user.role !== "mentor") return null;

  // Fallback ke data dummy mentorData jika endpoint profil mentor belum tersedia
  const mentorMock = getMentor(user.id) || getMentor("m1");
  return {
    ...mentorMock,
    id: user.id,
    nama: user.name ?? mentorMock?.nama ?? "Mentor Industri",
    email: user.email ?? mentorMock?.email ?? "",
  };
};
