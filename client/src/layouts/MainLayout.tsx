import { Suspense } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { Outlet } from "react-router-dom";
import { LoaderSpinner } from "../components/ui/LoaderSpinner";

const MainLayout = () => {
  return (
    <>
      <Navbar />
      <Suspense fallback={<LoaderSpinner />}>
        <Outlet />
      </Suspense>
      <Footer />
    </>
  );
};

export default MainLayout;
