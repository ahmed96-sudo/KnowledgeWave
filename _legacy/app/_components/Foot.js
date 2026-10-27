import Image from 'next/image'
import Link from 'next/link'
import "../globals.css"
{/* <Image
                src="/opening.jpg"
                alt="Home Logo"
                className='w-full pr-[19%]'
                width={700}
                height={700}
            /> */}

const Foot = () => {
    return (
        <footer className="h-[300px] containe flex flex-row items-center justify-between max-md:flex-col max-md:h-[600px] max-[450px]:h-[650px]">
            <div className='h-full w-[13%] max-md:w-full max-[1150px]:w-[25%] max-md:h-[30%]'>
                <div className='h-auto w-full max-md:w-[40%] max-md:h-[60%] max-md:mx-auto max-[450px]:w-[60%]'>
                    <Link href="/">
                        <Image
                            src="/logoNew1.jpg"
                            alt="Logo"
                            className='w-full h-full'
                            width={180}
                            height={100}
                        />
                    </Link>
                </div>
                <div className='h-auto w-full pt-[20px]'>
                    <h1 className='text-[#999] text-center'>CONTACT</h1>
                    <Link className='text-[#164e88] font-semibold hover:text-black block text-center max-[768px]:text-[12px]' href="email:asyd12855@gmail.com">asyd12855@gmail.com</Link>
                </div>
            </div>
            <div className='h-full w-[74%] flex flex-col justify-center max-md:w-full max-[1150px]:w-[50%]'>
                <nav className='h-[85%] w-full flex justify-center flex-row max-md:flex-row'>
                    <div className='flex flex-col justify-center mr-[100px] max-md:flex-col max-[400px]:mr-[50px]'>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/courses">Courses</Link>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/price">Pricing</Link>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/forum">Forum</Link>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/event">Events</Link>
                    </div>
                    <div className='flex flex-col justify-center max-md:flex-col'>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/faq">Support & FAQs</Link>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/about">About us</Link>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/contact">Contact</Link>
                        <Link className='h-[30px] font-medium flex justify-center items-center text-black hover:text-[#164E88] my-[10px]' href="/blog">Blog</Link>
                    </div>
                </nav>
                <p className='h-[15%] text-center text-[10px] max-md:text-[12px] max-md:mt-[20px] max-md:mb-[10px] max-[400px]:mb-[15px]'>COPYRIGHT &copy; 2024 KnowledgeWave. ALL RIGHTS RESERVED.<br/><Link href='/terms' className='hover:text-[#164e88]'>TERMS and PRIVACY POLICY</Link></p>
            </div>
            <div className='h-full w-[13%] pt-[2%] flex flex-col max-md:w-full max-md:items-center max-md:text-center max-[1150px]:w-[25%]'>
                <h1 className='font-bold'>Stay up to Date</h1>
                <p className='text-[#999] my-[10px]'>Stay informed on how You can make a difference </p>
                <form className='flex flex-row relative'>
                    <input className='h-[40px] rounded-[50px] w-[200px] border-[0.5px] border-[#164e88] pl-[15px] text-[14px] max-[950px]:w-[150px] max-md:w-[200px]' type="email" placeholder="Enter Your Email" required />
                    <button className='absolute left-[160px] max-[950px]:left-[110px] max-md:left-[160px]'>
                        <Image
                            src="/paper-plane-solid.svg"
                            alt="send Logo"
                            className='w-[40px] h-[40px] rounded-[50%] max-w-[40px] min-w-[40px]'
                            width={40}
                            height={40}
                        />
                    </button>
                </form>
            </div>
        </footer>
    )
}
export default Foot;