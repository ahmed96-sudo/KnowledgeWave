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
        <footer className="h-[200px] containe flex flex-row items-center justify-between w95 max-md:flex-col max-md:h-[600px]">
            <div className='h-full w-[13%] w25 max-md:w-full'>
                <div className='h-[50%] w-full'>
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
                <div className='h-[50%] w-full pt-[20px]'>
                    <h1 className='text-[#999] text-center'>CONTACT</h1>
                    <Link className='text-[#164e88] font-semibold hover:text-black block text-center max-[768px]:text-[12px]' href="email:asyd12855@gmail.com">asyd12855@gmail.com</Link>
                </div>
            </div>
            <div className='h-full w-[74%] flex flex-col justify-center w50 max-md:w-full max-md:flex-col'>
                <nav className='h-[70%] w-full flex justify-center pt-[20px] flex-col flexrow max-md:flex-row'>
                    <div className='flex flex-row justify-center flexcol max-md:flex-col'>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/course">Courses</Link>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/price">Pricing</Link>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/blog">Blog</Link>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/contact">Contact</Link>
                    </div>
                    <div className='flex flex-row justify-center flexcol max-md:flex-col'>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/about">About us</Link>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/event">Events</Link>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/faq">Support & FAQs</Link>
                        <Link className='h-[30px] font-medium mx-[20px] flex justify-center items-center text-black hover:text-[#164E88]' href="/category">Categories</Link>
                    </div>
                </nav>
                <p className='h-[30%] text-center text-[10px] max-md:text-[15px]'>COPYRIGHT &copy; 2023 KnowledgeWave. ALL RIGHTS RESERVED.<br/><Link href='/terms' className='hover:text-[#164e88]'>TERMS and PRIVACY POLICY</Link></p>
            </div>
            <div className='h-full w-[13%] flex flex-col justify-center w25 max-md:w-full max-md:items-center max-md:text-center'>
                <h1 className='font-bold'>Stay up to Date</h1>
                <p className='text-[#999] my-[10px]'>Stay informed on how You can make a difference </p>
                <form className='flex flex-row relative'>
                    <input className='h-[40px] rounded-[50px] w-[200px] border-[0.5px] border-[#164e88] pl-[15px] text-[14px] w150px f11px' type="email" placeholder="Enter Your Email" required />
                    <button className='absolute left-[160px] l110px'>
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