import Image from "next/image";

const SearchBar = () => {
    return (
        <section className="containe h-[200px] flex flex-col justify-evenly items-center">
            <h1 className="text-[45px] font-[500] max-sm:text-[25px]">Explore Our Courses</h1>
            <form className="w-full h-auto flex flex-row items-center justify-center relative">
                <input type="text" className="h-[50px] rounded-[50px] w-[70%] border-[0.5px] border-[#164e88] text-[25px] text-center max-sm:text-[16px] max-sm:w-full max-sm:text-left max-sm:pl-[20px]" placeholder="Search for any course" required />
                <button className="absolute right-[16%] bg-[#0056D2] rounded-[50%] h-[42px] w-[42px] flex items-center justify-center max-sm:right-[1%]">
                    <Image
                        src="/search-interface-symbol.png"
                        alt="search"
                        className='w-[20px] h-[20px] '
                        width={40}
                        height={40}
                    />
                </button>
            </form>
        </section>
    );
}
 
export default SearchBar;