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
        <section className='flex flex-col h-[200px] containe'>
            <h1 className='text-center'>Our Trusted Partners around the World</h1>
            <div className='flex flex-row justify-evenly mt-[20px]'>
                <div>
                    <Image
                        src="/uni1.jpg"
                        alt="Home Logo"
                        className='w-[200px] h-[200px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div>
                    <Image
                        src="/uni2.png"
                        alt="Home Logo"
                        className='w-[200px] h-[200px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div>
                    <Image
                        src="/uni3.png"
                        alt="Home Logo"
                        className='w-[200px] h-[200px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div>
                    <Image
                        src="/uni4.png"
                        alt="Home Logo"
                        className='w-[200px] h-[200px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div>
                    <Image
                        src="/uni5.jpg"
                        alt="Home Logo"
                        className='w-[200px] h-[200px]'
                        width={700}
                        height={700}
                    />
                </div>
            </div>
        </section>
    )
}
export default Partener;