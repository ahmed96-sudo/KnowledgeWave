import Link from "next/link";
const JoinForFree = () => {
    return (
        <section className="bg-[#00255d] h-[320px] w-full flex flex-col justify-center items-center">
            <h3 className="text-center text-white text-[30px]">Join for free and get the most of our Courses.</h3>
            <Link href={'signup'} className="h-[60px] w-[240px] text-[25px] font-[400] flex items-center justify-center mx-auto my-[20px] bg-[#164E88] text-white hover:bg-[#f9f9fb] hover:text-black transition-all duration-300">Join for Free</Link>
        </section>
    );
}

export default JoinForFree;