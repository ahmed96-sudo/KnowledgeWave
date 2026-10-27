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

const Partener = () => {
    return (
        <section className='flex flex-col h-[280px] w-[85%] my-[50px] mx-auto'>
            <h1 className='text-center mt-[10px]'>Our Trusted Partners around the World</h1>
            <div className='flex flex-row justify-evenly mt-[20px] max-[1024px]:overflow-auto max-[1024px]:flex-nowrap'>
                <div className='max-[1024px]:flex-grow-0 max-[1024px]:flex-shrink-0 max-[1024px]:basis-auto max-[1024px]:mr-[30px]'>
                    <Image
                        src="/uni1.jpg"
                        alt="Home Logo"
                        className='w-[200px] h-[200px] rounded-[40px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div className='max-[1024px]:flex-grow-0 max-[1024px]:flex-shrink-0 max-[1024px]:basis-auto max-[1024px]:mr-[30px]'>
                    <Image
                        src="/uni2.png"
                        alt="Home Logo"
                        className='w-[200px] h-[200px] rounded-[40px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div className='max-[1024px]:flex-grow-0 max-[1024px]:flex-shrink-0 max-[1024px]:basis-auto max-[1024px]:mr-[30px]'>
                    <Image
                        src="/uni3.png"
                        alt="Home Logo"
                        className='w-[200px] h-[200px] rounded-[40px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div className='max-[1024px]:flex-grow-0 max-[1024px]:flex-shrink-0 max-[1024px]:basis-auto max-[1024px]:mr-[30px]'>
                    <Image
                        src="/uni4.png"
                        alt="Home Logo"
                        className='w-[200px] h-[200px] rounded-[40px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div className='max-[1024px]:flex-grow-0 max-[1024px]:flex-shrink-0 max-[1024px]:basis-auto max-[1024px]:mr-[30px]'>
                    <Image
                        src="/uni5.jpg"
                        alt="Home Logo"
                        className='w-[200px] h-[200px] rounded-[40px]'
                        width={700}
                        height={700}
                    />
                </div>
            </div>
        </section>
    )
}
export default Partener;